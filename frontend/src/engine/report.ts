/**
 * report — imagery-first observation report for a place over the search window.
 *
 * Replaces CelesTrak/SGP4 orbit prediction with direct archive discovery:
 *   - Sentinel-2 & Landsat optical scenes (Planetary Computer / Earth Search STAC)
 *   - Sentinel-1 radar scenes (Planetary Computer `sentinel-1-rtc`)
 *   - Per-pixel cloud spot checks and prior clear-look cover scenes
 *   - Live geostationary weather frames (NASA GIBS GOES/Himawari + EUMETSAT Meteosat)
 */
import type { Capture, GeoFrameSource, GeoWatcher, LatLon, MessageRef, Pass, Place, ProgressEvent, Report } from '@/types'
import {
  ensureTz,
  geoCapture,
  geoCaptureFromItem,
  latestGeoFrame,
  noradForPlatform,
  searchCapturesDetailed,
  searchClearScenes,
  searchRadar,
  sentinel2PlanCovers,
  spotCheck,
} from '@/imagery'
import enEngine from '@/i18n/en/engine'
import { refMaker } from '@/i18n/messageRef'
import { DEG, MS_PER_DAY, RAD, sunElevationDeg } from '@/lib/geo'
import { isAbortError } from '@/imagery/net'
import { GEO_FRAMES } from '@/imagery/geoFrames'
import { assessImpact, assessMonitoring, buildEvidenceBundle, fetchEnvironmentalConditions } from '@/monitoring'

export interface ReportOptions {
  days?: number
  now?: number
  geoItem?: { norad: number; collection: string; itemId: string }
  onProgress?: (e: ProgressEvent) => void
  onPartial?: (r: EngineReport) => void
  onUpdate?: (r: EngineReport) => void
  onArchive?: (captures: Capture[]) => void
  onCover?: (cover: Capture) => void
  signal?: AbortSignal
  budgetMs?: number
}

export interface ReportTimings {
  catalogMs: number
  passesMs: number
  archiveMs: number
  weatherMs: number
  firstResultMs: number
  totalMs: number
  workers: number
}

export interface EngineReport extends Report {
  notes: MessageRef[]
  partial: boolean
  coverPending: boolean
  finalDueAt?: number
  timings: ReportTimings
}

export const REPORT_BUDGET_MS = 2_500
const ARCHIVE_TIMEOUT_MS = 20_000
const SPOT_CANDIDATES = 4
const SPOT_BUDGET_MS = 1_500
const COVER_WAIT_MS = 2_500
const COVER_LOOKBACK_DAYS = 60
const GEO_LIVE_WINDOW_MS = 3 * 3_600_000
const GEO_RADIUS_KM = 42_164
const EARTH_RADIUS_KM = 6_371
export const GEO_FRAME_PROBE = { halfSizeKm: 400, px: 176 }

const ref = refMaker<typeof enEngine>('engine')
export const OCEAN_NOTE: MessageRef = ref('note.openOcean')
const noop = () => undefined

interface GeoSpec {
  norad: number
  name: string
  operator: string
  subLon: number
  cadenceMin: number
  frames: GeoFrameSource
}

const GEO_SPECS: readonly GeoSpec[] = [
  { norad: 60133, name: 'GOES-19', operator: 'NOAA', subLon: -75.2, cadenceMin: GEO_FRAMES['goes-east'] ? 10 : 10, frames: 'goes-east' },
  { norad: 51850, name: 'GOES-18', operator: 'NOAA', subLon: -137.0, cadenceMin: 10, frames: 'goes-west' },
  { norad: 41836, name: 'Himawari-9', operator: 'JMA', subLon: 140.7, cadenceMin: 10, frames: 'himawari' },
  { norad: 54743, name: 'Meteosat-12', operator: 'EUMETSAT', subLon: 0, cadenceMin: 10, frames: 'meteosat-0deg' },
  { norad: 28912, name: 'Meteosat-9', operator: 'EUMETSAT', subLon: 45.5, cadenceMin: 15, frames: 'meteosat-iodc' },
]

function abortError(): Error {
  return new DOMException('Aborted', 'AbortError')
}

function throwIfAborted(signal?: AbortSignal) {
  if (signal?.aborted) throw abortError()
}

function safely<A>(fn: ((a: A) => void) | undefined, arg: A) {
  if (!fn) return
  try {
    fn(arg)
  } catch (err) {
    console.error('computeReport callback threw:', err)
  }
}

function withTimeout<T>(fn: (s: AbortSignal) => Promise<T>, ms: number, outer?: AbortSignal): Promise<T> {
  const c = new AbortController()
  const onAbort = () => c.abort()
  outer?.addEventListener('abort', onAbort, { once: true })
  const timer = setTimeout(() => {
    const e = new Error(`Timed out after ${ms} ms`)
    e.name = 'TimeoutError'
    c.abort(e)
  }, ms)
  return fn(c.signal).finally(() => {
    clearTimeout(timer)
    outer?.removeEventListener('abort', onAbort)
  })
}

function waitAtMost(p: Promise<unknown>, ms: number, signal?: AbortSignal): Promise<void> {
  if (ms <= 0) return Promise.resolve()
  return new Promise((resolve) => {
    let done = false
    const finish = () => {
      if (done) return
      done = true
      clearTimeout(t)
      signal?.removeEventListener('abort', finish)
      resolve()
    }
    const t = setTimeout(finish, ms)
    signal?.addEventListener('abort', finish, { once: true })
    p.then(finish, finish)
  })
}

const isDetailedCapture = (c: Capture) => c.collection === 'sentinel-2-l2a' || c.collection === 'landsat-c2-l2'

function scenesLackClearPhoto(captures: Capture[]): boolean {
  const detailed = captures.filter(isDetailedCapture)
  if (!detailed.length) return true
  return !detailed.some((c) => {
    if (c.spot === 'clear') return true
    if (c.spot === 'cloud' || c.spot === 'shadow' || c.spot === 'cirrus') return false
    return c.cloudCoverPct !== undefined && c.cloudCoverPct < 15
  })
}

async function checkSpots(captures: Capture[], place: LatLon, budgetMs: number, signal?: AbortSignal): Promise<void> {
  const picks = captures
    .filter(isDetailedCapture)
    .sort((a, b) => (a.cloudCoverPct ?? 101) - (b.cloudCoverPct ?? 101) || b.datetime - a.datetime)
    .slice(0, SPOT_CANDIDATES)
  if (!picks.length) return
  let open = true
  const all = Promise.all(
    picks.map((c) =>
      Promise.resolve()
        .then(() => spotCheck(c, place, signal))
        .then(
          ({ spot, clearFraction }) => {
            if (!open) return
            if (spot && spot !== 'unknown') c.spot = spot
            if (clearFraction !== undefined) c.clearFraction = clearFraction
          },
          () => undefined,
        ),
    ),
  )
  await waitAtMost(all, budgetMs, signal).catch(() => undefined)
  open = false
}

async function findClearCover(place: LatLon, windowStart: number, signal?: AbortSignal): Promise<Capture | undefined> {
  const from = windowStart - COVER_LOOKBACK_DAYS * MS_PER_DAY
  const candidates = await searchClearScenes(place, from, windowStart, signal).catch(() => [])
  for (const c of candidates) {
    throwIfAborted(signal)
    const { spot, clearFraction } = await spotCheck(c, place, signal).catch(() => ({ spot: 'unknown' as const, clearFraction: undefined }))
    if (spot !== 'unknown') c.spot = spot
    if (clearFraction !== undefined) c.clearFraction = clearFraction
    if (spot === 'clear' || (spot === 'unknown' && (c.cloudCoverPct ?? 101) < 10)) return c
  }
  return candidates[0]
}

function geoWatchersFor(place: LatLon, windowStart: number, windowEnd: number): GeoWatcher[] {
  const latR = place.lat * DEG
  const spanMin = Math.max(0, (windowEnd - windowStart) / 60_000)
  const out: GeoWatcher[] = []
  for (const g of GEO_SPECS) {
    const cosC = Math.cos(latR) * Math.cos((place.lon - g.subLon) * DEG)
    const sinC = Math.sqrt(Math.max(0, 1 - cosC * cosC))
    const elevationDeg = Math.atan2(GEO_RADIUS_KM * cosC - EARTH_RADIUS_KM, GEO_RADIUS_KM * sinC) * RAD
    if (elevationDeg <= 0) continue
    out.push({
      norad: g.norad,
      name: g.name,
      operator: g.operator,
      subLon: g.subLon,
      elevationDeg,
      cadenceMin: g.cadenceMin,
      imagesInWindow: Math.max(1, Math.floor(spanMin / g.cadenceMin)),
      frames: g.frames,
      rim: elevationDeg < 5,
    })
  }
  return out.sort((a, b) => b.elevationDeg - a.elevationDeg)
}

function captureToPass(c: Capture, place: LatLon, idx: number, geostationary?: true): Pass {
  const norad = c.norad ?? noradForPlatform(c.platform) ?? 900000 + idx
  const isGeo = geostationary === true
  return {
    id: `${norad}:${c.datetime}`,
    norad,
    tClosest: c.datetime,
    tStart: c.datetime - (isGeo ? 300_000 : 240_000),
    tEnd: c.datetime + (isGeo ? 300_000 : 240_000),
    groundDistanceKm: 0,
    offNadirDeg: 0,
    elevationDeg: 90,
    azimuthDeg: 0,
    altitudeKm: isGeo ? 35_786 : c.collection === 'sentinel-1-rtc' ? 693 : 786,
    groundSpeedKmS: isGeo ? 0 : 7.45,
    headingDeg: isGeo ? 90 : 193,
    node: 'descending',
    sunElevationDeg: c.sunElevationDeg ?? sunElevationDeg(place.lat, place.lon, c.datetime),
    inSwath: true,
    inFieldOfRegard: true,
    verdict: 'imaged',
    track: [],
    captureId: c.id,
    ...(isGeo ? { geostationary: true } : {}),
  }
}

export async function computeReport(place: Place, opts: ReportOptions = {}): Promise<EngineReport> {
  const { signal } = opts
  const tStart = performance.now()
  const days = opts.days ?? 7
  const windowEnd = opts.now ?? Date.now()
  const windowStart = windowEnd - days * MS_PER_DAY
  const latLon: LatLon = { lat: place.lat, lon: place.lon }
  const notes: MessageRef[] = []
  const emit = (stage: ProgressEvent['stage'], message: MessageRef, fraction?: number) => safely(opts.onProgress, { stage, message, fraction })
  throwIfAborted(signal)

  emit('archive', ref('progress.searchingArchives'), 0.15)
  const archiveStart = performance.now()
  let archiveFailed = false
  const onArchive = opts.onArchive ? (caps: Capture[]) => !signal?.aborted && safely(opts.onArchive, caps) : undefined

  const archiveP = withTimeout((s) => searchCapturesDetailed(latLon, windowStart, windowEnd, s, onArchive), ARCHIVE_TIMEOUT_MS, signal)
    .then((r) => {
      notes.push(...r.degraded)
      return r.captures
    })
    .catch((err): Capture[] => {
      if (isAbortError(err) && signal?.aborted) throw err
      archiveFailed = true
      notes.push(err instanceof Error && err.name === 'TimeoutError' ? ref('note.archiveSlow') : ref('note.archiveDown'))
      return []
    })

  const radarP = withTimeout((s) => searchRadar(latLon, windowStart, windowEnd, s), ARCHIVE_TIMEOUT_MS, signal).catch(() => [] as Capture[])
  const tzP = Promise.resolve().then(() => ensureTz()).catch(noop)
  const envP = fetchEnvironmentalConditions(place.lat, place.lon, signal).catch(() => ({ weather: undefined, air: undefined, flood: undefined, firms: undefined }))

  const geo = geoWatchersFor(place, windowStart, windowEnd)
  const geoShots: { pass: Pass; capture: Capture }[] = []

  const pushGeoCapture = (norad: number, capture: Capture) => {
    if (geoShots.some((g) => g.capture.id === capture.id)) return
    geoShots.push({ capture, pass: captureToPass({ ...capture, norad }, latLon, geoShots.length, true) })
  }

  if (opts.geoItem) {
    const capture = geoCaptureFromItem(opts.geoItem.collection, opts.geoItem.itemId, latLon, opts.geoItem.norad)
    if (capture) pushGeoCapture(opts.geoItem.norad, capture)
  }

  const geoPromises: Promise<void>[] = []
  if (Math.abs(Date.now() - windowEnd) < GEO_LIVE_WINDOW_MS) {
    for (const g of geo) {
      if (!g.frames || g.rim || geoShots.some((x) => x.pass.norad === g.norad)) continue
      const p = latestGeoFrame(g.frames, latLon, GEO_FRAME_PROBE, { signal, now: windowEnd })
        .then((frame) => {
          if (!frame || signal?.aborted) return
          const capture = geoCapture(g.frames!, frame, latLon, g.norad)
          if (capture) pushGeoCapture(g.norad, capture)
        })
        .catch(noop)
      geoPromises.push(p)
    }
  }

  const [opticalCaptures, radarCaptures] = await Promise.all([archiveP, radarP])
  throwIfAborted(signal)
  const archiveMs = performance.now() - archiveStart

  if (opts.onArchive && opticalCaptures.length && !signal?.aborted) {
    safely(opts.onArchive, [...opticalCaptures])
  }

  const spotP = checkSpots(opticalCaptures, latLon, SPOT_BUDGET_MS, signal)
  const planP =
    !archiveFailed && !opticalCaptures.some((c) => c.collection === 'sentinel-2-l2a')
      ? sentinel2PlanCovers(latLon, windowEnd, signal).catch(() => undefined)
      : Promise.resolve(undefined)

  const [, , env] = await Promise.all([spotP, tzP, envP])
  throwIfAborted(signal)

  const coversOcean = (await planP) === false
  if (coversOcean) notes.push(OCEAN_NOTE)

  let clearCover: Capture | undefined
  if (!archiveFailed && scenesLackClearPhoto(opticalCaptures)) {
    let coverOpen = true
    const coverCtl = new AbortController()
    const onOuterAbort = () => coverCtl.abort(signal?.reason)
    signal?.addEventListener('abort', onOuterAbort, { once: true })
    await waitAtMost(
      findClearCover(latLon, windowStart, coverCtl.signal).then((c) => {
        if (!coverOpen || coverCtl.signal.aborted) return
        clearCover = c
        if (c && !signal?.aborted) safely(opts.onCover, c)
      }),
      COVER_WAIT_MS,
      signal,
    )
    coverOpen = false
    signal?.removeEventListener('abort', onOuterAbort)
    if (!clearCover) coverCtl.abort()
  }

  // Wait up to 800 ms for the fastest geostationary frame before emitting, then stream any late geo frames.
  const weatherStart = performance.now()
  if (geoPromises.length) await waitAtMost(Promise.all(geoPromises), Math.min(800, opts.budgetMs ?? REPORT_BUDGET_MS), signal)
  const weatherMs = performance.now() - weatherStart
  throwIfAborted(signal)

  const build = (firstResultMs: number): EngineReport => {
    const baseCaptures = [...opticalCaptures, ...radarCaptures]
    const seenPass = new Set<string>()
    const leoPasses: Pass[] = []
    for (let i = 0; i < baseCaptures.length; i++) {
      const p = captureToPass(baseCaptures[i], latLon, i)
      if (seenPass.has(p.id)) continue
      seenPass.add(p.id)
      leoPasses.push(p)
    }
    const allPasses = [...leoPasses, ...geoShots.map((g) => g.pass)].sort((a, b) => a.tClosest - b.tClosest)
    const allCaptures = [...baseCaptures, ...geoShots.map((g) => g.capture)]
    const monitoring = assessMonitoring({
      weather: env.weather,
      air: env.air,
      flood: env.flood,
      captures: allCaptures,
      geoWatchers: geo.length,
      lat: place.lat,
      firmsHotspotsCount: env.firms?.configured ? env.firms.count : undefined,
    })
    monitoring.impact = assessImpact(monitoring, 25)
    monitoring.evidenceBundle = buildEvidenceBundle(monitoring, place.label, place.lat, place.lon, env.firms?.hotspots)
    const totalMs = performance.now() - tStart
    return {
      place,
      windowStart,
      windowEnd,
      generatedAt: Date.now(),
      catalogFetchedAt: new Date(windowEnd).toISOString(),
      passes: allPasses,
      captures: allCaptures,
      geo: geo.map((g) => ({ ...g })),
      monitoring,
      notes: [...notes],
      partial: false,
      archiveFailed,
      coverPending: false,
      ...(clearCover ? { clearCover } : {}),
      counts: {
        satellitesConsidered: new Set([...allPasses.map((p) => p.norad), ...geo.map((g) => g.norad)]).size,
        passes: leoPasses.length,
        imaged: leoPasses.length,
        likely: 0,
        could: 0,
        overhead: 0,
      },
      timings: {
        catalogMs: 0,
        passesMs: 0,
        archiveMs,
        weatherMs,
        firstResultMs,
        totalMs,
        workers: 0,
      },
    }
  }

  const firstResultMs = performance.now() - tStart
  const report = build(firstResultMs)
  emit('done', ref('progress.done', { passes: report.counts.passes, images: report.captures.length }), 1)

  if (opts.onUpdate && geoPromises.length) {
    void Promise.all(geoPromises).then(() => {
      if (signal?.aborted) return
      const updated = build(firstResultMs)
      if (updated.captures.length > report.captures.length) safely(opts.onUpdate, updated)
    })
  }

  return report
}
