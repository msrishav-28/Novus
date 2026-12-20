/**
 * Screen-space DOM over the canvas: the place coordinate label and its acquisition line.
 *
 * The scene projects anchors in useFrame (runtime.anchors); this overlay applies them through listeners flushed at
 * FRAME.anchors, writing transforms directly (no React re-render per frame). Kept outside the R3F tree on purpose:
 * drei <Html> re-creates a React root on the same element under StrictMode and can lose its content (React 19).
 *
 * The coordinate label respects the UI that is on screen (store.uiInsets), avoids unsafe areas, and moves below the
 * reticle when neither side fits; it uses 2 decimals on narrow phones.
 * Sizes are kept current by ResizeObservers, so the per-frame path only writes styles and never forces a layout.
 * Departing labels stay mounted for 240 ms at opacity 0, so they fade instead of popping (M11).
 *
 * When the selected pass imaged the place, its local time and ground resolution appear under the coordinates.
 *
 * Words come from the 'globe' namespace (src/i18n/en/globe.ts), each line one message with its slots (the clock, the
 * zone, the resolution), so a language orders them its own way. Coordinates, clocks and zones use international notation.
 */
import { useEffect, useRef, useState, type RefObject } from 'react'
import enGlobe from '@/i18n/en/globe'
import { withUnits } from '@/i18n/Rich'
import { useMsgs } from '@/i18n/runtime'
import { ensureTz, timeZoneAt, tzReady } from '@/imagery'
import { isStacked } from '@/lib/layout'
import { selectSelectedPass, useApp } from '@/state/store'
// The pure time module only, never the '@/ui/results' index (that is the lazy results chunk).
import { fmtLocalTime, zoneAbbr } from '@/ui/results/lib/time'
import { fmtLat, fmtLon, fmtUtcTime } from '@/ui/system/format'
import { safeAreaSides } from '@/ui/system/viewport'
import { captureOf } from './acquisition'
import { placeAnchorId } from './PlaceMarker'
import type { GlobeRuntime } from './runtime'
import s from './GlobeCanvas.module.css'

/** Gap to the bezel: bezel inset + 12 (12 + 10 on stacked layouts, 16 + 12 on desktop). */
const edgeFor = (stacked: boolean) => (stacked ? 22 : 28)
/** Departing labels stay mounted this long (the .anchor opacity transition). */
const DEPART_MS = 240

/** "13:05" in UTC (a geostationary scan's time before the zone table is in). */
const utcClock = (ms: number) => {
  const d = new Date(ms)
  return `${String(d.getUTCHours()).padStart(2, '0')}:${String(d.getUTCMinutes()).padStart(2, '0')}`
}

export function GlobeOverlay({ runtime }: { runtime: GlobeRuntime }) {
  const m = useMsgs(enGlobe)
  const place = useApp((st) => st.report?.place ?? st.place)
  const pass = useApp(selectSelectedPass)

  const root = useRef<HTMLDivElement>(null)
  const vp = useSizeRef(root)

  const places = useDeparting(place, (p) => `${p.lat.toFixed(5)},${p.lon.toFixed(5)}`)
  const tzLoaded = useTzReady()
  /**
   * When a pass imaged the place: its local time there, as the pass header says it ("11:21:13", "EST"; UTC until the
   * zone table is in). A geostationary scan's crossing is known to about a minute (engine geostationary.ts): no seconds.
   */
  const imagedTime = (t: number, about: boolean): { clock: string; zone: string } => {
    if (place && tzLoaded) {
      const tz = timeZoneAt(place.lat, place.lon)
      return { clock: fmtLocalTime(t, tz, !about), zone: zoneAbbr(t, tz) }
    }
    return { clock: about ? utcClock(t) : fmtUtcTime(t), zone: 'UTC' }
  }
  // The capture line under the coordinates: the image's local time and its ground resolution (a geostationary
  // frame's pixel is in km).
  const report = useApp((st) => st.report)
  const cap = pass && pass.verdict === 'imaged' ? captureOf(report, pass) : undefined
  let acqLine: string | undefined
  if (pass && cap) {
    const { clock, zone } = imagedTime(pass.tClosest, !!pass.geostationary)
    const resolution = cap.gsdM >= 1000 ? m.resolutionKm(Math.round(cap.gsdM / 1000)) : m.resolutionM(Math.round(cap.gsdM))
    acqLine = pass.geostationary ? m.acquiredAbout(clock, zone, resolution) : m.acquired(clock, zone, resolution)
  }

  return (
    <div ref={root} className={s.overlay} aria-hidden>
      {places.map(({ key, item, leaving }) => (
        <PlaceLabel
          key={key}
          runtime={runtime}
          vp={vp}
          id={placeAnchorId(key)}
          lat={item.lat}
          lon={item.lon}
          leaving={leaving}
          acq={acqLine}
          passId={pass?.id}
        />
      ))}
    </div>
  )
}

/** True once the time-zone table is in (it normally is long before a pass opens); re-renders when it lands. */
function useTzReady(): boolean {
  const [ready, setReady] = useState(tzReady)
  useEffect(() => {
    if (ready) return
    let alive = true
    void ensureTz().then(() => alive && setReady(tzReady()))
    return () => {
      alive = false
    }
  }, [ready])
  return ready
}

/**
 * The current item plus the ones that just left, flagged `leaving` for DEPART_MS (derived during render, so a
 * new item mounts in the same commit as the change). `cur` must be referentially stable between renders.
 */
function useDeparting<T>(cur: T | undefined, keyOf: (t: T) => string): { key: string; item: T; leaving: boolean }[] {
  const [list, setList] = useState<{ key: string; item: T; leaving: boolean }[]>([])
  const curKey = cur !== undefined ? keyOf(cur) : undefined
  let next = list
  const stale =
    list.some((e) => e.leaving !== (e.key !== curKey) || (e.key === curKey && e.item !== cur)) ||
    (curKey !== undefined && !list.some((e) => e.key === curKey))
  if (stale) {
    next = list.map((e) => (e.key === curKey ? { key: e.key, item: cur as T, leaving: false } : e.leaving ? e : { ...e, leaving: true }))
    if (curKey !== undefined && !next.some((e) => e.key === curKey)) next.push({ key: curKey, item: cur as T, leaving: false })
    setList(next)
  }
  useEffect(() => {
    const leaving = new Set(next.filter((e) => e.leaving).map((e) => e.key))
    if (!leaving.size) return
    const id = window.setTimeout(() => setList((l) => l.filter((e) => !(e.leaving && leaving.has(e.key)))), DEPART_MS)
    return () => window.clearTimeout(id)
  }, [next])
  return next
}

/** Live CSS size of an element, kept in a ref by a ResizeObserver (no layout reads in the frame loop). */
function useSizeRef(ref: RefObject<HTMLElement | null>): RefObject<{ w: number; h: number }> {
  const size = useRef({ w: 0, h: 0 })
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const read = () => {
      size.current = { w: el.offsetWidth, h: el.offsetHeight }
    }
    read()
    if (typeof ResizeObserver === 'undefined') return
    const ro = new ResizeObserver(read)
    ro.observe(el)
    return () => ro.disconnect()
  }, [ref])
  return size
}

/** Viewport size for placement; falls back to the window before the first measurement. */
const sizeOf = (vp: RefObject<{ w: number; h: number }>) => ({ W: vp.current.w || window.innerWidth, H: vp.current.h || window.innerHeight })

function useAnchorListener(runtime: GlobeRuntime, fn: () => void) {
  const ref = useRef(fn)
  ref.current = fn
  useEffect(() => {
    const l = () => ref.current()
    runtime.anchorListeners.add(l)
    return () => {
      runtime.anchorListeners.delete(l)
    }
  }, [runtime])
}

/** Gap between the reticle centre and the coordinate label's plate (matches .coord left/right / top). */
const COORD_OFFSET = 30

function PlaceLabel({
  runtime,
  vp,
  id,
  lat,
  lon,
  leaving,
  acq,
  passId,
}: {
  runtime: GlobeRuntime
  vp: RefObject<{ w: number; h: number }>
  id: string
  lat: number
  lon: number
  leaving: boolean
  /** "ACQUIRED 11:21:13 EST · 10 m" for the selected imaged pass */
  acq?: string
  passId?: string
}) {
  const el = useRef<HTMLDivElement>(null)
  const label = useRef<HTMLDivElement>(null)
  const acqEl = useRef<HTMLDivElement>(null)
  const acqShown = useRef(false)
  const labelSize = useSizeRef(label)
  const last = useRef({ x: NaN, y: NaN, op: '', want: '', wantAt: 0, side: '' as '' | 'right' | 'left' | 'below', dx: 0 })
  const [narrow, setNarrow] = useState(() => typeof window !== 'undefined' && window.innerWidth <= 400)
  useAnchorListener(runtime, () => {
    const a = runtime.anchors.get(id)
    const d = el.current
    if (!d) return
    const st = last.current
    const want = a?.visible && !leaving ? '1' : '0'
    const now = performance.now()
    if (want !== st.want) {
      st.want = want
      st.wantAt = now
    }
    if (want !== st.op && (leaving || st.op === '' || now - st.wantAt >= 160)) {
      st.op = want
      d.style.opacity = want
    }
    // The capture line: once the capture has happened (or at once when nothing is live), never during the approach.
    const q = runtime.acq
    const showAcq = !!acq && !!passId && q.passId === passId && q.imaged && !q.armed
    if (showAcq !== acqShown.current && acqEl.current) {
      acqShown.current = showAcq
      acqEl.current.hidden = !showAcq
    }
    const { W, H } = sizeOf(vp)
    const isNarrow = W <= 400
    if (isNarrow !== narrow) setNarrow(isNarrow)
    if (!a?.visible) return
    const x = Math.round(a.x)
    const y = Math.round(a.y)
    if (x !== st.x || y !== st.y) {
      st.x = x
      st.y = y
      d.style.transform = `translate3d(${x}px, ${y}px, 0)`
    }
    // Right of the reticle; else left (right-aligned); else centred below it. Bounds are the free columns
    // inside the bezel, so the coordinates are never clipped or under a panel; a side that would touch the
    // selected satellite's callout box is skipped.
    const ins = useApp.getState().uiInsets
    const edge = edgeFor(isStacked(W, H))
    // Clear of a landscape notch and the rounded corners too (PH-04).
    const safe = safeAreaSides()
    const lo = ins.left + edge + safe.left
    const hi = W - ins.right - edge - safe.right
    const { w, h } = labelSize.current
    const cb = runtime.calloutBox
    const clear = (x0: number, y0: number, x1: number, y1: number) =>
      !cb.visible || x1 + 4 < cb.x0 || x0 - 4 > cb.x1 || y1 + 4 < cb.y0 || y0 - 4 > cb.y1
    const top = y - 10
    const side =
      x + COORD_OFFSET + w <= hi && clear(x + COORD_OFFSET, top, x + COORD_OFFSET + w, top + h)
        ? 'right'
        : x - COORD_OFFSET - w >= lo && clear(x - COORD_OFFSET - w, top, x - COORD_OFFSET, top + h)
          ? 'left'
          : 'below'
    if (side !== st.side) {
      st.side = side
      d.classList.toggle(s.coordFlip, side === 'left')
      d.classList.toggle(s.coordBelow, side === 'below')
    }
    // Centred below the reticle, but never past the free columns (INT-06: in a narrow band it crossed the bezel).
    const dx = side === 'below' && w > 0 ? Math.round(Math.min(Math.max(x, lo + w / 2), Math.max(lo + w / 2, hi - w / 2)) - x) : 0
    if (dx !== st.dx && label.current) {
      st.dx = dx
      label.current.style.setProperty('--below-dx', `${dx}px`)
    }
  })
  const digits = narrow ? 2 : 4
  return (
    <div ref={el} className={[s.anchor, leaving ? s.leaving : ''].join(' ')} style={{ opacity: 0 }}>
      <div ref={label} className={s.coord}>
        {fmtLat(lat, digits)} {fmtLon(lon, digits)}
        <div ref={acqEl} className={s.coordAcq} hidden>
          {acq ? withUnits(acq) : null}
        </div>
      </div>
    </div>
  )
}
