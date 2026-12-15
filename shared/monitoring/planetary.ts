// Pure planetary hazard domain module.
// No emoji: use terse ASCII telemetry codes only (EQ, WF, VC, ST, FL, LS, DR, IC, HZ, HT, CL, GW, OZ).

export type PlanetaryHazardKind =
  | 'earthquake'
  | 'wildfire'
  | 'volcano'
  | 'severeStorm'
  | 'flood'
  | 'landslide'
  | 'drought'
  | 'seaLakeIce'
  | 'dustHaze'
  | 'extremeHeat'
  | 'extremeCold'
  | 'globalWarming'
  | 'ozone'

export type PlanetarySeverity = 1 | 2 | 3 | 4 | 5

export interface PlanetaryHazardEvent {
  // Stable, source-prefixed id (e.g. "usgs:nc73872510"). Stable across polls for diffing.
  id: string
  kind: PlanetaryHazardKind
  lat: number
  lng: number
  title: string
  severity: PlanetarySeverity
  // Native magnitude in source unit (Mw, acres, kts, C, ...). Optional.
  magnitude?: number
  magnitudeUnit?: string
  source: string // "USGS" | "EONET" | "Open-Meteo" | "INDICATOR"
  observedAt: number // epoch ms
  url?: string
}

export type PlanetaryNoticeReason = 'new' | 'escalating' | 'worsening'

export interface PlanetaryNotice {
  id: string // hazard event id
  kind: PlanetaryHazardKind
  reason: PlanetaryNoticeReason
  severity: PlanetarySeverity
  lat: number
  lng: number
  title: string
  noticedAt: number
}

export interface DiffPlanetaryOptions {
  // New events below this severity are tracked but not surfaced. Default 2.
  minSeverityForNew?: PlanetarySeverity
}

export const KIND_CODES: Record<PlanetaryHazardKind, string> = {
  earthquake: 'EQ',
  wildfire: 'WF',
  volcano: 'VC',
  severeStorm: 'ST',
  flood: 'FL',
  landslide: 'LS',
  drought: 'DR',
  seaLakeIce: 'IC',
  dustHaze: 'HZ',
  extremeHeat: 'HT',
  extremeCold: 'CL',
  globalWarming: 'GW',
  ozone: 'OZ',
}

export const SEVERITY_LABELS: Record<PlanetarySeverity, string> = {
  1: 'LOW',
  2: 'MODERATE',
  3: 'HIGH',
  4: 'SEVERE',
  5: 'CRITICAL',
}

const DEFAULT_SEVERITY: Record<PlanetaryHazardKind, PlanetarySeverity> = {
  earthquake: 2,
  wildfire: 3,
  volcano: 3,
  severeStorm: 3,
  flood: 3,
  landslide: 3,
  drought: 2,
  seaLakeIce: 2,
  dustHaze: 2,
  extremeHeat: 3,
  extremeCold: 3,
  globalWarming: 3,
  ozone: 3,
}

export function clampPlanetarySeverity(n: number): PlanetarySeverity {
  const r = Math.round(n)
  if (r <= 1) return 1
  if (r >= 5) return 5
  return r as PlanetarySeverity
}

// ---- USGS earthquakes ----

const USGS_ALL_DAY =
  'https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/all_day.geojson'

interface UsgsFeature {
  id?: string
  properties?: {
    mag?: number | null
    place?: string | null
    time?: number | null
    url?: string | null
  }
  geometry?: { coordinates?: number[] | null } | null
}

interface UsgsResponse {
  features?: UsgsFeature[]
}

function quakeSeverity(mag: number): PlanetarySeverity {
  if (mag >= 6) return 5
  if (mag >= 5) return 4
  if (mag >= 4) return 3
  if (mag >= 2.5) return 2
  return 1
}

export function parseUsgsGeoJson(data: unknown, nowMs = Date.now()): PlanetaryHazardEvent[] {
  if (!data || typeof data !== 'object') return []
  const d = data as UsgsResponse
  const out: PlanetaryHazardEvent[] = []
  for (const f of d.features ?? []) {
    const coords = f.geometry?.coordinates
    const mag = f.properties?.mag
    if (!coords || coords.length < 2 || typeof mag !== 'number') continue
    const [lng, lat] = coords
    if (typeof lat !== 'number' || typeof lng !== 'number') continue
    out.push({
      id: `usgs:${f.id ?? `${lat},${lng},${f.properties?.time ?? nowMs}`}`,
      kind: 'earthquake',
      lat,
      lng,
      title: f.properties?.place ?? `M${mag.toFixed(1)} earthquake`,
      severity: quakeSeverity(mag),
      magnitude: mag,
      magnitudeUnit: 'Mw',
      source: 'USGS',
      observedAt: f.properties?.time ?? nowMs,
      url: f.properties?.url ?? undefined,
    })
  }
  return out
}

export type FetchLike = (input: string) => Promise<{ ok: boolean; json(): Promise<unknown> }>

export async function fetchUsgsEarthquakes(fetchFn: FetchLike = fetch as unknown as FetchLike): Promise<PlanetaryHazardEvent[]> {
  try {
    const res = await fetchFn(USGS_ALL_DAY)
    if (!res.ok) return []
    return parseUsgsGeoJson(await res.json())
  } catch {
    return []
  }
}

// ---- NASA EONET ----

const EONET_EVENTS = 'https://eonet.gsfc.nasa.gov/api/v3/events?status=open&days=20'

interface EonetGeometry {
  magnitudeValue?: number | null
  magnitudeUnit?: string | null
  date?: string | null
  type?: string | null
  coordinates?: unknown
}

interface EonetEvent {
  id?: string
  title?: string
  link?: string
  categories?: Array<{ id?: string; title?: string }>
  sources?: Array<{ url?: string }>
  geometry?: EonetGeometry[]
}

interface EonetResponse {
  events?: EonetEvent[]
}

function eonetCategoryToKind(categoryId: string): PlanetaryHazardKind | null {
  switch (categoryId) {
    case 'wildfires': return 'wildfire'
    case 'volcanoes': return 'volcano'
    case 'severeStorms': return 'severeStorm'
    case 'floods': return 'flood'
    case 'landslides': return 'landslide'
    case 'drought': return 'drought'
    case 'seaLakeIce': return 'seaLakeIce'
    case 'dustHaze': return 'dustHaze'
    case 'earthquakes': return 'earthquake'
    default: return null
  }
}

function eonetPoint(geom: EonetGeometry): { lat: number; lng: number } | null {
  const c = geom.coordinates
  if (!Array.isArray(c)) return null
  // Point: [lon, lat]
  if (typeof c[0] === 'number' && typeof c[1] === 'number') {
    return { lng: c[0], lat: c[1] }
  }
  // Polygon: [[[lon,lat], ...]] -> centroid of first ring
  const ring = (c as unknown[])[0]
  if (Array.isArray(ring) && ring.length > 0) {
    let sx = 0
    let sy = 0
    let n = 0
    for (const p of ring as unknown[]) {
      if (Array.isArray(p) && typeof p[0] === 'number' && typeof p[1] === 'number') {
        sx += p[0]
        sy += p[1]
        n++
      }
    }
    if (n > 0) return { lng: sx / n, lat: sy / n }
  }
  return null
}

function eonetSeverity(
  kind: PlanetaryHazardKind,
  mag: number | null | undefined,
  unit: string | null | undefined,
): PlanetarySeverity {
  const base = DEFAULT_SEVERITY[kind]
  if (typeof mag !== 'number' || Number.isNaN(mag)) return base
  const u = (unit ?? '').toLowerCase()
  if (kind === 'wildfire') {
    if (u.includes('acre')) return clampPlanetarySeverity(mag >= 50000 ? 5 : mag >= 10000 ? 4 : mag >= 1000 ? 3 : 2)
    if (u.includes('mw')) return clampPlanetarySeverity(mag >= 1000 ? 5 : mag >= 300 ? 4 : mag >= 100 ? 3 : 2)
  }
  if (kind === 'severeStorm') {
    if (u.includes('kts') || u.includes('knot')) return clampPlanetarySeverity(mag >= 113 ? 5 : mag >= 96 ? 4 : mag >= 64 ? 3 : 2)
    if (u.includes('mb')) return clampPlanetarySeverity(mag <= 940 ? 5 : mag <= 965 ? 4 : mag <= 990 ? 3 : 2)
  }
  return base
}

export function parseEonetEvents(data: unknown, nowMs = Date.now()): PlanetaryHazardEvent[] {
  if (!data || typeof data !== 'object') return []
  const d = data as EonetResponse
  const out: PlanetaryHazardEvent[] = []
  for (const ev of d.events ?? []) {
    const categoryId = ev.categories?.[0]?.id
    if (!categoryId) continue
    const kind = eonetCategoryToKind(categoryId)
    if (!kind) continue
    const geoms = ev.geometry ?? []
    if (geoms.length === 0) continue
    const geom = geoms[geoms.length - 1] // most recent
    const point = eonetPoint(geom)
    if (!point) continue
    const observedAt = geom.date ? Date.parse(geom.date) : nowMs
    out.push({
      id: `eonet:${ev.id ?? `${point.lat},${point.lng}`}`,
      kind,
      lat: point.lat,
      lng: point.lng,
      title: ev.title ?? kind.toUpperCase(),
      severity: eonetSeverity(kind, geom.magnitudeValue, geom.magnitudeUnit),
      magnitude: typeof geom.magnitudeValue === 'number' ? geom.magnitudeValue : undefined,
      magnitudeUnit: geom.magnitudeUnit ?? undefined,
      source: 'EONET',
      observedAt: Number.isNaN(observedAt) ? nowMs : observedAt,
      url: ev.sources?.[0]?.url ?? ev.link,
    })
  }
  return out
}

export async function fetchEonetHazards(fetchFn: FetchLike = fetch as unknown as FetchLike): Promise<PlanetaryHazardEvent[]> {
  try {
    const res = await fetchFn(EONET_EVENTS)
    if (!res.ok) return []
    return parseEonetEvents(await res.json())
  } catch {
    return []
  }
}

export interface PlanetaryHazardFetchResult {
  hazards: PlanetaryHazardEvent[]
  sourceOk: { USGS: boolean; EONET: boolean }
}

export async function fetchAllPlanetaryHazards(
  fetchFn: FetchLike = fetch as unknown as FetchLike,
): Promise<PlanetaryHazardFetchResult> {
  const [quakes, eonet] = await Promise.all([fetchUsgsEarthquakes(fetchFn), fetchEonetHazards(fetchFn)])
  return {
    hazards: [...quakes, ...eonet],
    sourceOk: { USGS: quakes.length > 0, EONET: eonet.length > 0 },
  }
}
// ---- Climate / indicators ----

export interface WeatherLike {
  lat: number
  lon: number
  temp: number
  city: string
}

const HEAT_THRESHOLD_C = 40
const COLD_THRESHOLD_C = -20

function heatSeverity(t: number): PlanetarySeverity {
  return clampPlanetarySeverity(t >= 48 ? 5 : t >= 45 ? 4 : t >= 42 ? 4 : 3)
}
function coldSeverity(t: number): PlanetarySeverity {
  return clampPlanetarySeverity(t <= -40 ? 5 : t <= -30 ? 4 : 3)
}

export function deriveExtremeTemp(points: WeatherLike[], nowMs = Date.now()): PlanetaryHazardEvent[] {
  const out: PlanetaryHazardEvent[] = []
  for (const p of points) {
    if (typeof p.temp !== 'number') continue
    if (p.temp >= HEAT_THRESHOLD_C) {
      out.push({
        id: `extreme:heat:${p.city}`,
        kind: 'extremeHeat',
        lat: p.lat,
        lng: p.lon,
        title: `Extreme heat at ${p.city} (${p.temp.toFixed(0)}C)`,
        severity: heatSeverity(p.temp),
        magnitude: p.temp,
        magnitudeUnit: 'C',
        source: 'Open-Meteo',
        observedAt: nowMs,
      })
    } else if (p.temp <= COLD_THRESHOLD_C) {
      out.push({
        id: `extreme:cold:${p.city}`,
        kind: 'extremeCold',
        lat: p.lat,
        lng: p.lon,
        title: `Extreme cold at ${p.city} (${p.temp.toFixed(0)}C)`,
        severity: coldSeverity(p.temp),
        magnitude: p.temp,
        magnitudeUnit: 'C',
        source: 'Open-Meteo',
        observedAt: nowMs,
      })
    }
  }
  return out
}

interface Indicator {
  kind: 'globalWarming' | 'ozone'
  lat: number
  lng: number
  title: string
  severity: PlanetarySeverity
}

const INDICATORS: Indicator[] = [
  { kind: 'globalWarming', lat: 80, lng: 0, title: 'Arctic amplification - warming ~4x global rate', severity: 5 },
  { kind: 'globalWarming', lat: 72, lng: -40, title: 'Greenland ice-sheet mass loss', severity: 4 },
  { kind: 'globalWarming', lat: -79, lng: -110, title: 'West Antarctic ice-sheet destabilization', severity: 4 },
  { kind: 'globalWarming', lat: -18.3, lng: 147.7, title: 'Great Barrier Reef - mass coral bleaching', severity: 4 },
  { kind: 'globalWarming', lat: 67, lng: 130, title: 'Siberian permafrost thaw', severity: 3 },
  { kind: 'ozone', lat: -82, lng: 0, title: 'Antarctic ozone hole (seasonal)', severity: 4 },
  { kind: 'ozone', lat: 88, lng: 0, title: 'Arctic ozone depletion (episodic)', severity: 3 },
]

export function climateIndicators(nowMs = Date.now()): PlanetaryHazardEvent[] {
  return INDICATORS.map((ind, i) => ({
    id: `indicator:${ind.kind}:${i}`,
    kind: ind.kind,
    lat: ind.lat,
    lng: ind.lng,
    title: ind.title,
    severity: ind.severity,
    source: 'INDICATOR',
    observedAt: nowMs,
  }))
}

// ---- Noticing / diff ----

export interface NoticingResult {
  notices: PlanetaryNotice[]
  index: Map<string, PlanetaryHazardEvent>
}

function toNotice(ev: PlanetaryHazardEvent, reason: PlanetaryNoticeReason, nowMs: number): PlanetaryNotice {
  return {
    id: ev.id,
    kind: ev.kind,
    reason,
    severity: ev.severity,
    lat: ev.lat,
    lng: ev.lng,
    title: ev.title,
    noticedAt: nowMs,
  }
}

export function diffPlanetaryHazards(
  prev: Map<string, PlanetaryHazardEvent>,
  next: PlanetaryHazardEvent[],
  nowMs: number,
  opts: DiffPlanetaryOptions = {},
): NoticingResult {
  const minNew = opts.minSeverityForNew ?? 2
  const notices: PlanetaryNotice[] = []
  const index = new Map<string, PlanetaryHazardEvent>()

  for (const ev of next) {
    index.set(ev.id, ev)
    const before = prev.get(ev.id)
    if (!before) {
      if (ev.severity >= minNew) notices.push(toNotice(ev, 'new', nowMs))
      continue
    }
    if (ev.severity > before.severity) {
      notices.push(toNotice(ev, 'escalating', nowMs))
    } else if (
      typeof ev.magnitude === 'number' &&
      typeof before.magnitude === 'number' &&
      ev.magnitude > before.magnitude * 1.1
    ) {
      notices.push(toNotice(ev, 'worsening', nowMs))
    }
    // Unchanged lingering events are intentionally suppressed.
  }

  return { notices, index }
}

export function rankPlanetaryNotices(notices: PlanetaryNotice[]): PlanetaryNotice[] {
  return [...notices].sort((a, b) => {
    if (b.severity !== a.severity) return b.severity - a.severity
    return b.noticedAt - a.noticedAt
  })
}

export function mergePlanetaryFeed(
  existing: PlanetaryNotice[],
  incoming: PlanetaryNotice[],
  cap = 200,
): PlanetaryNotice[] {
  if (incoming.length === 0) return existing
  const combined = [...incoming, ...existing]
  return combined.length <= cap ? combined : combined.slice(0, cap)
}

// ---- Geo helpers ----

const EARTH_RADIUS_KM = 6371

function toRad(deg: number): number {
  return (deg * Math.PI) / 180
}

export function distanceKmBetween(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const dLat = toRad(lat2 - lat1)
  const dLon = toRad(lon2 - lon1)
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2)
  return 2 * EARTH_RADIUS_KM * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
}

export interface HazardWithDistance extends PlanetaryHazardEvent {
  distanceKm: number
}

export function filterHazardsNear(
  hazards: PlanetaryHazardEvent[],
  lat: number,
  lon: number,
  radiusKm: number,
): HazardWithDistance[] {
  const out: HazardWithDistance[] = []
  for (const h of hazards) {
    const distanceKm = distanceKmBetween(lat, lon, h.lat, h.lng)
    if (distanceKm <= radiusKm) out.push({ ...h, distanceKm })
  }
  out.sort((a, b) => {
    if (b.severity !== a.severity) return b.severity - a.severity
    return a.distanceKm - b.distanceKm
  })
  return out
}
