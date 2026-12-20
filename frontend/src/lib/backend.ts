/**
 * Browser client for the Overflight backend (Supabase, RPC-only; see supabase/migrations).
 *
 *   createShare(input)    store a shared pass → { id, url } | null
 *   getShare(id)          read a shared pass (counts a view) → Share | null
 *
 * Talks to PostgREST directly with fetch (no supabase-js in the bundle), using the publishable key
 * from VITE_SUPABASE_URL / VITE_SUPABASE_PUBLISHABLE_KEY. The key is public by design: it can only
 * call the RPCs granted to `anon`.
 *
 * Searches are counted by the analytics events alone (src/lib/telemetry.ts). The separate per-search lookup
 * (`record_lookup`, read only by `get_stats`) was retired in migration 0035: it duplicated the events' search
 * counts, never stopped growing, and was a quarter of the database's requests.
 *
 * Contract: nothing here ever throws or rejects. If the env vars are missing, the network fails,
 * the request times out, or the response is malformed, the result is `null` (or a no-op), and the
 * app carries on without the feature.
 */
import type { Capture, CaptureCollection, Pass, Place } from '@/types'
import { curatedId, curatedPlace } from '@/ui/landing/places'

// ── Types ───────────────────────────────────────────────────────────────────────────────────

/** The capture fields a share keeps: enough to re-render the crop and name the source. */
export interface ShareCapture {
  collection: CaptureCollection
  itemId: string
  provider?: Capture['provider']
  platform?: string
  datetime?: number
  cloudCoverPct?: number
  gsdM?: number
}

/** A Pass without its ground track. The server coarsens geometry to ~1 km / 1 s precision. */
export type SharePass = Partial<Omit<Pass, 'track'>>

export interface Share {
  id: string
  /** epoch ms */
  createdAt?: number
  placeLabel: string
  /** Rounded to 0.01° (~1 km) by the server */
  lat: number
  lon: number
  norad?: number
  satName?: string
  verdict?: Pass['verdict']
  /** epoch ms, to the second */
  tClosest?: number
  capture?: ShareCapture
  pass?: SharePass
  views?: number
}

export interface CreateShareInput {
  placeLabel: string
  lat: number
  lon: number
  pass: Pass
  capture?: Capture
  /** Display name for the card headline ("Sentinel-2C"); derived from the capture if omitted. */
  satName?: string
  /** N, the satellites that watched the place that week: the card reads "7 satellites watched Waterloo." (stored as pass.weekSatellites) */
  satellites?: number
}

export interface CreatedShare {
  id: string
  /** Absolute share link (/s/<id>), the one to copy and post */
  url: string
}

// ── Config ──────────────────────────────────────────────────────────────────────────────────

interface Config {
  url: string
  key: string
}

function readConfig(): Config | null {
  // Literal `import.meta.env.VITE_*` so Vite can inline the values at build time.
  const url = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim()
  const key = (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined)?.trim()
  if (!url || !key || !/^https:\/\/[^/]+/.test(url)) return null
  return { url: url.replace(/\/+$/, ''), key }
}

let warned = false
function config(): Config | null {
  const c = readConfig()
  if (!c && !warned && import.meta.env?.DEV) {
    warned = true
    console.info('[backend] VITE_SUPABASE_URL / VITE_SUPABASE_PUBLISHABLE_KEY not set: shares are disabled.')
  }
  return c
}

/** True when the backend env vars are present (the features may still be unreachable). */
export function backendConfigured(): boolean {
  return readConfig() !== null
}

// ── Transport ───────────────────────────────────────────────────────────────────────────────

/**
 * Per-call timeouts. `read` (get_share) outlives boot's share cap on purpose: a share that answers after the
 * landing appeared still opens if the landing is untouched (controller, within 15 s of boot).
 */
export const TIMEOUTS = { share: 10_000, read: 12_000 } as const

type RpcResult = { ok: true; data: unknown } | { ok: false; status: number }

/**
 * POST /rest/v1/rpc/<fn>. Resolves (never rejects) with the parsed JSON or a failure status
 * (0 = network error, timeout, abort, or not configured).
 */
async function rpc(fn: string, body: unknown, opts: { timeoutMs: number; signal?: AbortSignal }): Promise<RpcResult> {
  const cfg = config()
  if (!cfg) return { ok: false, status: 0 }
  if (opts.signal?.aborted) return { ok: false, status: 0 }
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), opts.timeoutMs)
  const onAbort = () => ctrl.abort()
  opts.signal?.addEventListener('abort', onAbort, { once: true })
  try {
    const res = await fetch(`${cfg.url}/rest/v1/rpc/${fn}`, {
      method: 'POST',
      headers: {
        apikey: cfg.key,
        authorization: `Bearer ${cfg.key}`,
        'content-type': 'application/json',
        accept: 'application/json',
      },
      body: JSON.stringify(body),
      signal: ctrl.signal,
      credentials: 'omit',
      cache: 'no-store',
    })
    if (!res.ok) return { ok: false, status: res.status }
    // A void RPC answers 204 No Content.
    const text = res.status === 204 ? '' : await res.text()
    return { ok: true, data: text ? (JSON.parse(text) as unknown) : null }
  } catch {
    return { ok: false, status: 0 }
  } finally {
    clearTimeout(timer)
    opts.signal?.removeEventListener('abort', onAbort)
  }
}

// ── Validation helpers ──────────────────────────────────────────────────────────────────────

const SHARE_ID_RE = /^[0-9a-z]{8}$/
export const isShareId = (id: unknown): id is string => typeof id === 'string' && SHARE_ID_RE.test(id)

const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v)
const finite = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v)
const optNum = (v: unknown): number | undefined => (finite(v) ? v : undefined)
/** A finite number within [min, max], else undefined (out-of-range values are dropped, never clamped). */
const numIn = (v: unknown, min: number, max: number): number | undefined => (finite(v) && v >= min && v <= max ? v : undefined)
/** First `max` code points (never splits a surrogate pair, which JSON → jsonb would reject). */
const clip = (s: string, max: number): string => {
  const cps = Array.from(s)
  return cps.length > max ? cps.slice(0, max).join('') : s
}
const optStr = (v: unknown, max = 200): string | undefined => (typeof v === 'string' && v.trim() ? clip(v.trim(), max) : undefined)
const round = (n: number, d: number) => Math.round(n * 10 ** d) / 10 ** d
const VERDICTS = ['imaged', 'likely', 'could', 'overhead'] as const
const verdictOf = (v: unknown): Pass['verdict'] | undefined => (VERDICTS as readonly unknown[]).includes(v) ? (v as Pass['verdict']) : undefined
const COLLECTIONS: readonly CaptureCollection[] = [
  'sentinel-2-l2a',
  'landsat-c2-l2',
  'gibs-viirs-noaa20',
  'gibs-viirs-noaa21',
  'gibs-viirs-snpp',
  'gibs-modis-terra',
  'gibs-modis-aqua',
  'gibs-goes-east',
  'gibs-goes-west',
  'gibs-himawari',
  'sentinel-1-rtc',
  'eumetsat-meteosat-0deg',
  'eumetsat-meteosat-iodc',
]

/** "Waterloo" stays; "123 King St" or "43.4723°N 80.5449°W" fall back to the city in the sublabel. */
export function cityLevelLabel(place: Pick<Place, 'label' | 'sublabel'>): string | undefined {
  const specific = (s: string) => /\d/.test(s)
  const label = place.label?.trim()
  if (label && !specific(label)) return label.slice(0, 80)
  const city = place.sublabel?.split(',')[0]?.trim()
  return city && !specific(city) ? city.slice(0, 80) : undefined
}

/** The place fields that name it, as the stats read them. `source` and `canonicalLabel` tell a curated place. */
type Named = Pick<Place, 'label' | 'sublabel'> & Partial<Pick<Place, 'source' | 'canonicalLabel'>>

/**
 * A place as the usage stats name it (the search event), so one example chip is one row in every
 * language. A curated place (an example chip or a Surprise me pick, shown in the visitor's language by
 * ui/landing/curated.ts) takes its English label AND sublabel from the curated table itself (ui/landing/places.ts),
 * not from what is on screen; a deep link's curated place (source 'url', no sublabel: app/links.ts linkPlaceIn) takes
 * its English label, canonicalLabel. Any other place is returned as it is (geocoder names are data, kept as they
 * came), and so is every place in English.
 */
export function canonicalPlace<P extends Named>(place: P): P {
  const { label, source, canonicalLabel } = place
  const id = source ? curatedId({ label, source, canonicalLabel }) : undefined
  if (id) {
    const en = curatedPlace(id)
    return en.label === label && en.sublabel === place.sublabel ? place : { ...place, label: en.label, sublabel: en.sublabel }
  }
  return canonicalLabel === undefined || canonicalLabel === label ? place : { ...place, label: canonicalLabel }
}

const PLATFORM_NAMES: Record<string, string> = {
  'noaa-20': 'NOAA-20',
  'noaa-21': 'NOAA-21',
  'suomi-npp': 'Suomi NPP',
  terra: 'Terra',
  aqua: 'Aqua',
  'goes-east': 'GOES-East',
  'goes-west': 'GOES-West',
  himawari: 'Himawari',
}

/** "sentinel-2c" → "Sentinel-2C", "landsat-9" → "Landsat 9" (for cards when no name was given). */
export function platformDisplayName(platform: string | undefined): string | undefined {
  if (!platform) return undefined
  const p = platform.trim().toLowerCase()
  const s2 = /^sentinel-(\d)([a-z])$/.exec(p)
  if (s2) return `Sentinel-${s2[1]}${s2[2].toUpperCase()}`
  const ls = /^landsat-(\d+)$/.exec(p)
  if (ls) return `Landsat ${ls[1]}`
  return PLATFORM_NAMES[p] ?? (p ? p[0].toUpperCase() + p.slice(1) : undefined)
}

// ── createShare ─────────────────────────────────────────────────────────────────────────────

/** The JSON payload for create_share (exported for tests). Track dropped, numbers trimmed. */
export function sharePayload(input: CreateShareInput): Record<string, unknown> | null {
  const { pass, capture } = input
  const label = input.placeLabel?.trim()
  if (!label || !finite(input.lat) || !finite(input.lon) || Math.abs(input.lat) > 90 || Math.abs(input.lon) > 180) return null
  if (!pass || !finite(pass.norad) || !finite(pass.tClosest) || !verdictOf(pass.verdict)) return null
  const { track: _track, ...rest } = pass
  void _track
  const p: Record<string, unknown> = { ...rest }
  for (const [k, v] of Object.entries(p)) if (typeof v === 'number' && !Number.isFinite(v)) delete p[k]
  if (finite(input.satellites) && input.satellites >= 1) p.weekSatellites = Math.round(input.satellites)
  return {
    // The server caps labels at 120 characters (code points).
    placeLabel: Array.from(label).length > 120 ? `${clip(label, 119).trimEnd()}…` : label,
    lat: round(input.lat, 4),
    lon: round(input.lon, 4),
    satName: optStr(input.satName, 80) ?? platformDisplayName(capture?.platform),
    pass: p,
    capture: capture
      ? {
          collection: capture.collection,
          itemId: capture.itemId,
          provider: capture.provider,
          platform: capture.platform,
          datetime: capture.datetime,
          cloudCoverPct: optNum(capture.cloudCoverPct),
          gsdM: optNum(capture.gsdM),
          spot: capture.spot,
        }
      : undefined,
  }
}

/** Absolute share link for an id: what people paste. Unfurls with the card. */
export function shareUrl(id: string, origin: string = typeof location !== 'undefined' ? location.origin : ''): string {
  return `${origin}/s/${id}`
}

/** The 1200×630 card for a share (also what og:image points to). */
export function shareCardUrl(id: string, origin: string = typeof location !== 'undefined' ? location.origin : ''): string {
  return `${origin}/api/og?id=${id}`
}

/**
 * Store a shared pass. Resolves `{ id, url }`, or null when the backend is unavailable, the input
 * is invalid, or the server is rate-limiting this area (≥ 10 shares a minute).
 */
export async function createShare(input: CreateShareInput, opts: { signal?: AbortSignal } = {}): Promise<CreatedShare | null> {
  const payload = sharePayload(input)
  if (!payload) return null
  const r = await rpc('create_share', { payload }, { timeoutMs: TIMEOUTS.share, signal: opts.signal })
  if (!r.ok || !isShareId(r.data)) return null
  return { id: r.data, url: shareUrl(r.data) }
}

// ── getShare ────────────────────────────────────────────────────────────────────────────────

function captureOf(v: unknown): ShareCapture | undefined {
  if (!isObj(v) || !(COLLECTIONS as readonly unknown[]).includes(v.collection) || typeof v.itemId !== 'string' || !v.itemId) return undefined
  return {
    collection: v.collection as CaptureCollection,
    itemId: v.itemId,
    provider: v.provider === 'earth-search' || v.provider === 'planetary-computer' || v.provider === 'gibs' || v.provider === 'eumetsat' ? v.provider : undefined,
    platform: optStr(v.platform, 40),
    datetime: optNum(v.datetime),
    cloudCoverPct: numIn(v.cloudCoverPct, 0, 100),
    gsdM: numIn(v.gsdM, 0.1, 100_000),
  }
}

/**
 * The stored pass, re-validated field by field (same ranges as create_share), so the app never
 * renders a value the pass didn't have. Missing or implausible fields are left out.
 */
function passOf(v: unknown): SharePass | undefined {
  if (!isObj(v)) return undefined
  const p: SharePass = {
    id: optStr(v.id, 40),
    norad: numIn(v.norad, 1, 999_999_999),
    tClosest: optNum(v.tClosest),
    tStart: optNum(v.tStart),
    tEnd: optNum(v.tEnd),
    groundDistanceKm: numIn(v.groundDistanceKm, 0, 20_100),
    offNadirDeg: numIn(v.offNadirDeg, 0, 90),
    elevationDeg: numIn(v.elevationDeg, -90, 90),
    azimuthDeg: numIn(v.azimuthDeg, 0, 360),
    altitudeKm: numIn(v.altitudeKm, 100, 400_000),
    groundSpeedKmS: numIn(v.groundSpeedKmS, 0, 12),
    headingDeg: numIn(v.headingDeg, 0, 360),
    node: v.node === 'ascending' || v.node === 'descending' ? v.node : undefined,
    sunElevationDeg: numIn(v.sunElevationDeg, -90, 90),
    inSwath: typeof v.inSwath === 'boolean' ? v.inSwath : undefined,
    inFieldOfRegard: typeof v.inFieldOfRegard === 'boolean' ? v.inFieldOfRegard : undefined,
    verdict: verdictOf(v.verdict),
    captureId: optStr(v.captureId, 160),
  }
  for (const k of Object.keys(p) as (keyof SharePass)[]) if (p[k] === undefined) delete p[k]
  return p
}

/** Parse the get_share RPC result (exported for tests). Null unless it is a usable share. */
export function parseShare(v: unknown): Share | null {
  if (!isObj(v) || !isShareId(v.id)) return null
  const placeLabel = optStr(v.placeLabel, 120)
  if (!placeLabel || !finite(v.lat) || !finite(v.lon) || Math.abs(v.lat) > 90 || Math.abs(v.lon) > 180) return null
  return {
    id: v.id,
    createdAt: optNum(v.createdAt),
    placeLabel,
    lat: v.lat,
    lon: v.lon,
    norad: numIn(v.norad, 1, 999_999_999),
    satName: optStr(v.satName, 80),
    verdict: verdictOf(v.verdict),
    tClosest: optNum(v.tClosest),
    capture: captureOf(v.capture),
    pass: passOf(v.pass),
    views: optNum(v.views),
  }
}

/** Read a shared pass and count the view. Null if unknown, malformed or unreachable. */
export async function getShare(id: string, opts: { signal?: AbortSignal } = {}): Promise<Share | null> {
  const clean = typeof id === 'string' ? id.trim().toLowerCase() : ''
  if (!isShareId(clean)) return null
  const r = await rpc('get_share', { p_id: clean }, { timeoutMs: TIMEOUTS.read, signal: opts.signal })
  return r.ok ? parseShare(r.data) : null
}

// ── Novus AOI Watchlist & Snapshots (Supabase RPC + local fallback) ─────────────────────────

export interface WatchlistAoi {
  id: string
  label: string
  lat: number
  lon: number
  radiusKm: number
  overallScore: number
  overallLevel: 'LOW' | 'MODERATE' | 'HIGH' | 'EXTREME'
  dominantHazard: string
  updatedAt: string
}

export interface RecordMonitorSnapshotInput {
  aoiId: string
  overallScore: number
  dominantHazard: string
  tempC?: number
  precip30dMm?: number
  usAqi?: number
  firmsCount?: number
}

export interface MonitorSnapshot {
  id: number
  aoiId: string
  overallScore: number
  overallLevel: WatchlistAoi['overallLevel']
  dominantHazard: string
  tempC?: number
  precip30dMm?: number
  usAqi?: number
  firmsCount: number
  capturedAt: string
}

const AOI_STORAGE_KEY = 'novus.aois'

function riskLevelFromScore(score: number): WatchlistAoi['overallLevel'] {
  if (score >= 75) return 'EXTREME'
  if (score >= 50) return 'HIGH'
  if (score >= 25) return 'MODERATE'
  return 'LOW'
}

function riskLevelOf(v: unknown, score: number): WatchlistAoi['overallLevel'] {
  if (v === 'LOW' || v === 'MODERATE' || v === 'HIGH' || v === 'EXTREME') return v
  return riskLevelFromScore(score)
}

function readLocalAois(): WatchlistAoi[] {
  try {
    const raw = localStorage.getItem(AOI_STORAGE_KEY)
    const parsed = raw ? (JSON.parse(raw) as unknown) : []
    if (!Array.isArray(parsed)) return []
    const valid: WatchlistAoi[] = []
    for (const row of parsed) {
      if (!isObj(row)) continue
      const id = optStr(row.id, 64)
      const label = optStr(row.label, 120)
      const lat = numIn(row.lat, -90, 90)
      const lon = numIn(row.lon, -180, 180)
      const radiusKm = numIn(row.radiusKm, 1, 100)
      const overallScore = numIn(row.overallScore, 0, 100)
      if (!id || !label || lat === undefined || lon === undefined || radiusKm === undefined || overallScore === undefined) {
        continue
      }
      const score = Math.round(overallScore)
      valid.push({
        id,
        label,
        lat: round(lat, 2),
        lon: round(lon, 2),
        radiusKm: Math.round(radiusKm),
        overallScore: score,
        overallLevel: riskLevelFromScore(score),
        dominantHazard: optStr(row.dominantHazard, 40) ?? 'Wildfire',
        updatedAt: typeof row.updatedAt === 'string' && row.updatedAt.trim() ? row.updatedAt.trim().slice(0, 48) : new Date().toISOString(),
      })
      if (valid.length >= 20) break
    }
    return valid
  } catch {
    return []
  }
}

function writeLocalAois(items: WatchlistAoi[]): void {
  try {
    localStorage.setItem(AOI_STORAGE_KEY, JSON.stringify(items.slice(0, 20)))
  } catch {
    /* ignore quota/private mode errors */
  }
}

export async function pinAoiWatchlist(input: Omit<WatchlistAoi, 'id' | 'updatedAt'>): Promise<WatchlistAoi[]> {
  const label = optStr(input.label, 120)
  if (!label || !finite(input.lat) || !finite(input.lon) || Math.abs(input.lat) > 90 || Math.abs(input.lon) > 180) {
    return readLocalAois()
  }
  const lat = round(input.lat, 2)
  const lon = round(input.lon, 2)
  const radiusKm = finite(input.radiusKm) ? Math.max(1, Math.min(100, Math.round(input.radiusKm))) : 25
  const overallScore = finite(input.overallScore) ? Math.max(0, Math.min(100, Math.round(input.overallScore))) : 0
  const overallLevel = riskLevelFromScore(overallScore)
  const dominantHazard = optStr(input.dominantHazard, 40) ?? 'Wildfire'
  const localId = `${lat.toFixed(2)}:${lon.toFixed(2)}:${radiusKm}`
  const updatedAt = new Date().toISOString()

  const draft: WatchlistAoi = {
    id: localId,
    label,
    lat,
    lon,
    radiusKm,
    overallScore,
    overallLevel,
    dominantHazard,
    updatedAt,
  }

  const dedupe = (items: WatchlistAoi[], keepId: string) =>
    items.filter((a) => a.id !== keepId && a.id !== localId && !(a.lat === lat && a.lon === lon && a.radiusKm === radiusKm))

  const nextLocal = [draft, ...dedupe(readLocalAois(), localId)].slice(0, 20)
  writeLocalAois(nextLocal)

  const r = await rpc(
    'pin_aoi',
    {
      p_label: label,
      p_lat: lat,
      p_lon: lon,
      p_radius_km: radiusKm,
      p_overall_score: overallScore,
      p_overall_level: overallLevel,
      p_dominant_hazard: dominantHazard,
    },
    { timeoutMs: TIMEOUTS.share },
  )

  const remoteId = r.ok ? optStr(r.data, 64) : undefined
  if (remoteId && remoteId !== localId) {
    const synced: WatchlistAoi = { ...draft, id: remoteId }
    const nextSynced = [synced, ...dedupe(readLocalAois(), remoteId)].slice(0, 20)
    writeLocalAois(nextSynced)
    return nextSynced
  }

  return nextLocal
}

export async function listAois(limit = 12, opts: { signal?: AbortSignal } = {}): Promise<WatchlistAoi[]> {
  const pLimit = finite(limit) ? Math.max(1, Math.min(30, Math.round(limit))) : 12
  const r = await rpc('list_aois', { p_limit: pLimit }, { timeoutMs: TIMEOUTS.read, signal: opts.signal })
  if (r.ok && Array.isArray(r.data)) {
    const remote: WatchlistAoi[] = []
    for (const row of r.data) {
      if (!isObj(row) || typeof row.id !== 'string' || typeof row.label !== 'string') continue
      const id = optStr(row.id, 64)
      const label = optStr(row.label, 120)
      const lat = row.lat !== null && row.lat !== undefined ? numIn(Number(row.lat), -90, 90) : undefined
      const lon = row.lon !== null && row.lon !== undefined ? numIn(Number(row.lon), -180, 180) : undefined
      if (!id || !label || lat === undefined || lon === undefined) continue
      const overallScore = row.overall_score !== null && row.overall_score !== undefined ? (numIn(Math.round(Number(row.overall_score)), 0, 100) ?? 0) : 0
      remote.push({
        id,
        label,
        lat,
        lon,
        radiusKm: row.radius_km !== null && row.radius_km !== undefined ? (numIn(Math.round(Number(row.radius_km)), 1, 100) ?? 25) : 25,
        overallScore,
        overallLevel: riskLevelOf(row.overall_level, overallScore),
        dominantHazard: optStr(row.dominant_hazard, 40) ?? 'Wildfire',
        updatedAt: typeof row.updated_at === 'string' && row.updated_at ? row.updated_at : new Date().toISOString(),
      })
    }
    if (remote.length) return remote.slice(0, pLimit)
  }
  return readLocalAois().slice(0, pLimit)
}

export async function listAoiWatchlist(): Promise<WatchlistAoi[]> {
  return listAois(12)
}

export async function recordMonitorSnapshot(
  input: RecordMonitorSnapshotInput,
  opts: { signal?: AbortSignal } = {},
): Promise<number | null> {
  const aoiId = optStr(input.aoiId, 64)
  if (!aoiId || !finite(input.overallScore)) return null
  const overallScore = Math.max(0, Math.min(100, Math.round(input.overallScore)))
  const dominantHazard = optStr(input.dominantHazard, 40) ?? 'Wildfire'
  const tempRaw = numIn(input.tempC, -90, 70)
  const precipRaw = numIn(input.precip30dMm, 0, 10_000)
  const aqiRaw = numIn(input.usAqi, 0, 1000)
  const firmsRaw = numIn(input.firmsCount, 0, 100_000)

  const r = await rpc(
    'record_monitor_snapshot',
    {
      p_aoi_id: aoiId,
      p_overall_score: overallScore,
      p_dominant_hazard: dominantHazard,
      p_temp_c: tempRaw !== undefined ? round(tempRaw, 1) : null,
      p_precip_30d_mm: precipRaw !== undefined ? round(precipRaw, 1) : null,
      p_us_aqi: aqiRaw !== undefined ? Math.round(aqiRaw) : null,
      p_firms_count: firmsRaw !== undefined ? Math.round(firmsRaw) : 0,
    },
    { timeoutMs: TIMEOUTS.share, signal: opts.signal },
  )

  if (!r.ok) return null
  const id = typeof r.data === 'number' ? r.data : typeof r.data === 'string' && /^\d+$/.test(r.data) ? Number(r.data) : NaN
  return Number.isSafeInteger(id) && id > 0 ? id : null
}

export async function listMonitorSnapshots(
  aoiId: string,
  limit = 24,
  opts: { signal?: AbortSignal } = {},
): Promise<MonitorSnapshot[]> {
  const cleanId = optStr(aoiId, 64)
  if (!cleanId) return []
  const pLimit = finite(limit) ? Math.max(1, Math.min(48, Math.round(limit))) : 24
  const r = await rpc('list_monitor_snapshots', { p_aoi_id: cleanId, p_limit: pLimit }, { timeoutMs: TIMEOUTS.read, signal: opts.signal })
  if (!r.ok || !Array.isArray(r.data)) return []

  const out: MonitorSnapshot[] = []
  for (const row of r.data) {
    if (!isObj(row)) continue
    const id = typeof row.id === 'number' ? row.id : typeof row.id === 'string' && /^\d+$/.test(row.id) ? Number(row.id) : NaN
    const score = row.overall_score !== null && row.overall_score !== undefined ? numIn(Math.round(Number(row.overall_score)), 0, 100) : undefined
    if (!Number.isSafeInteger(id) || id <= 0 || score === undefined) continue
    out.push({
      id,
      aoiId: optStr(row.aoi_id, 64) ?? cleanId,
      overallScore: score,
      overallLevel: riskLevelOf(row.overall_level, score),
      dominantHazard: optStr(row.dominant_hazard, 40) ?? 'Wildfire',
      tempC: row.temp_c !== null && row.temp_c !== undefined ? numIn(Number(row.temp_c), -90, 70) : undefined,
      precip30dMm: row.precip_30d_mm !== null && row.precip_30d_mm !== undefined ? numIn(Number(row.precip_30d_mm), 0, 10_000) : undefined,
      usAqi: row.us_aqi !== null && row.us_aqi !== undefined ? numIn(Math.round(Number(row.us_aqi)), 0, 1000) : undefined,
      firmsCount:
        row.firms_count !== null && row.firms_count !== undefined
          ? (numIn(Math.round(Number(row.firms_count)), 0, 100_000) ?? 0)
          : 0,
      capturedAt: typeof row.captured_at === 'string' && row.captured_at ? row.captured_at : new Date().toISOString(),
    })
  }
  return out
}
