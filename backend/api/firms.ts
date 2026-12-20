/**
 * GET /api/firms?lat=..&lon=..&radius_km=25&days=2
 * NASA FIRMS active thermal hotspot detections using ONLY active VIIRS sensors
 * (NOAA-20 and NOAA-21; MODIS Terra & VIIRS S-NPP retired in 2026).
 * Degrades cleanly with 200 { configured: false, hotspots: [] } when FIRMS_MAP_KEY is unset.
 */
import type { FirmsHotspot } from '../../shared/monitoring/types.js'

export const FIRMS_SENSORS = ['VIIRS_NOAA20_NRT', 'VIIRS_NOAA21_NRT'] as const
const KM_PER_DEG_LAT = 111.32

export interface FirmsResult {
  configured: boolean
  sensors: readonly string[]
  sensorsFailed: string[]
  degraded: boolean
  count: number
  hotspots: FirmsHotspot[]
}

const MAX_CSV_LINES = 2000

const json = (body: unknown, status = 200, cc = 'public, max-age=120, s-maxage=600', headOnly = false) =>
  new Response(headOnly ? null : JSON.stringify(body), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': cc,
      'x-content-type-options': 'nosniff',
    },
  })

function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const toRad = (d: number) => (d * Math.PI) / 180
  const dLat = toRad(lat2 - lat1)
  const dLon = toRad(lon2 - lon1)
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
}

function normalizeConfidence(raw: string): FirmsHotspot['confidence'] {
  const v = raw.trim().toLowerCase()
  if (v === 'h' || v === 'high') return 'high'
  if (v === 'l' || v === 'low') return 'low'
  return 'nominal'
}

/** Split a geographic bounding box across ±180° antimeridian into 1 or 2 valid [west, south, east, north] tuples. */
export function splitAntimeridianBboxes(
  rawWest: number,
  south: number,
  rawEast: number,
  north: number,
): Array<[number, number, number, number]> {
  const r4 = (v: number) => {
    const n = Math.round(v * 10_000) / 10_000
    return n === 0 ? 0 : n
  }
  const s = Math.max(-90, Math.min(90, r4(south)))
  const n = Math.max(-90, Math.min(90, r4(north)))
  if (rawEast - rawWest >= 360) {
    return [[-180, s, 180, n]]
  }
  if (rawWest < -180) {
    return [
      [Math.max(-180, r4(rawWest + 360)), s, 180, n],
      [-180, s, Math.min(180, r4(rawEast)), n],
    ]
  }
  if (rawEast > 180) {
    return [
      [Math.max(-180, r4(rawWest)), s, 180, n],
      [-180, s, Math.min(180, r4(rawEast - 360)), n],
    ]
  }
  return [[Math.max(-180, r4(rawWest)), s, Math.min(180, r4(rawEast)), n]]
}

export function buildFirmsBboxes(lat: number, lon: number, radiusKm: number): string[] {
  const dLat = radiusKm / KM_PER_DEG_LAT
  const cosLat = Math.max(0.15, Math.cos((lat * Math.PI) / 180))
  const dLon = Math.min(180, radiusKm / (KM_PER_DEG_LAT * cosLat))
  return splitAntimeridianBboxes(lon - dLon, lat - dLat, lon + dLon, lat + dLat).map(
    ([w, s, e, n]) => `${w.toFixed(4)},${s.toFixed(4)},${e.toFixed(4)},${n.toFixed(4)}`,
  )
}

export function parseFirmsCsv(
  csv: string,
  centerLat: number,
  centerLon: number,
  radiusKm: number,
  satellite: 'NOAA-20' | 'NOAA-21',
): FirmsHotspot[] {
  const trimmed = csv.trim()
  if (!trimmed) return []
  const lines = trimmed.split(/\r?\n/, MAX_CSV_LINES + 1)
  if (lines.length < 2) return []
  const headers = lines[0].split(',').map((h) => h.trim().toLowerCase())
  const iLat = headers.indexOf('latitude')
  const iLon = headers.indexOf('longitude')
  const iBright = headers.findIndex((h) => h === 'bright_ti4' || h === 'brightness')
  const iFrp = headers.indexOf('frp')
  const iDate = headers.indexOf('acq_date')
  const iTime = headers.indexOf('acq_time')
  const iConf = headers.indexOf('confidence')
  if (iLat < 0 || iLon < 0) return []

  const out: FirmsHotspot[] = []
  for (let i = 1; i < lines.length && i < MAX_CSV_LINES; i++) {
    const line = lines[i].trim()
    if (!line) continue
    const cols = line.split(',')
    if (cols.length < headers.length) continue
    const rawLat = cols[iLat].trim()
    const rawLon = cols[iLon].trim()
    if (!rawLat || !rawLon) continue
    const lat = Number(rawLat)
    const lon = Number(rawLon)
    if (!Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180) continue
    const distanceKm = haversineKm(centerLat, centerLon, lat, lon)
    if (distanceKm > radiusKm) continue

    let brightnessK = 300
    if (iBright >= 0) {
      const rawBright = cols[iBright].trim()
      if (!rawBright) continue
      const b = Number(rawBright)
      if (!Number.isFinite(b) || b < 200 || b > 600) continue
      brightnessK = b
    }

    let frpMw = 0
    if (iFrp >= 0) {
      const rawFrp = cols[iFrp].trim()
      if (!rawFrp) continue
      const f = Number(rawFrp)
      if (!Number.isFinite(f) || f < 0 || f > 100_000) continue
      frpMw = f
    }

    out.push({
      lat: Math.round(lat * 1000) / 1000,
      lon: Math.round(lon * 1000) / 1000,
      brightnessK: Math.round(brightnessK * 10) / 10,
      frpMw: Math.round(frpMw * 10) / 10,
      confidence: iConf >= 0 ? normalizeConfidence(cols[iConf]) : 'nominal',
      satellite,
      acqDate: iDate >= 0 ? cols[iDate].trim().slice(0, 16) : '',
      acqTime: iTime >= 0 ? cols[iTime].trim().slice(0, 4).padStart(4, '0') : '',
      distanceKm: Math.round(distanceKm * 10) / 10,
    })
  }
  return out
}

export async function queryFirmsHotspots(
  lat: number,
  lon: number,
  radiusKm: number,
  days: number,
  mapKey: string | undefined,
  fetchFn: typeof fetch = fetch,
): Promise<FirmsResult> {
  const key = mapKey?.trim()
  if (!key || !/^[A-Za-z0-9]{16,64}$/.test(key)) {
    return { configured: false, sensors: FIRMS_SENSORS, sensorsFailed: [], degraded: false, count: 0, hotspots: [] }
  }

  const rKm = Number.isFinite(radiusKm) ? Math.max(5, Math.min(100, Math.round(radiusKm))) : 25
  const d = Number.isFinite(days) ? Math.max(1, Math.min(7, Math.round(days))) : 2
  const bboxes = buildFirmsBboxes(lat, lon, rKm)

  const tasks = FIRMS_SENSORS.map(async (sensor) => {
    const sat: 'NOAA-20' | 'NOAA-21' = sensor === 'VIIRS_NOAA20_NRT' ? 'NOAA-20' : 'NOAA-21'
    const boxResults = await Promise.allSettled(
      bboxes.map(async (bbox) => {
        const url = `https://firms.modaps.eosdis.nasa.gov/api/area/csv/${key}/${sensor}/${bbox}/${d}`
        const res = await fetchFn(url, { signal: AbortSignal.timeout(5000) })
        if (!res.ok) throw new Error(`HTTP ${res.status}`)
        const text = await res.text()
        const head = text.trimStart()
        if (head && (head.startsWith('<') || /^invalid\b/i.test(head))) {
          throw new Error('Upstream error payload')
        }
        return parseFirmsCsv(text, lat, lon, rKm, sat)
      }),
    )
    let failed = false
    const hits: FirmsHotspot[] = []
    for (const r of boxResults) {
      if (r.status === 'fulfilled') hits.push(...r.value)
      else failed = true
    }
    return { sensor, failed, hits }
  })

  const settled = await Promise.all(tasks)
  const sensorsFailed: string[] = []
  const seen = new Set<string>()
  const combined: FirmsHotspot[] = []
  for (const r of settled) {
    if (r.failed) sensorsFailed.push(r.sensor)
    for (const h of r.hits) {
      const dedupKey = `${h.satellite}|${h.acqDate}|${h.acqTime}|${h.lat}|${h.lon}|${h.brightnessK}|${h.frpMw}`
      if (seen.has(dedupKey)) continue
      seen.add(dedupKey)
      combined.push(h)
    }
  }
  combined.sort((a, b) => b.frpMw - a.frpMw)
  return {
    configured: true,
    sensors: FIRMS_SENSORS,
    sensorsFailed,
    degraded: sensorsFailed.length > 0,
    count: combined.length,
    hotspots: combined.slice(0, 100),
  }
}

export async function handleFirms(
  request: Request,
  env?: { FIRMS_MAP_KEY?: string },
  fetchFn: typeof fetch = fetch,
): Promise<Response> {
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    return json({ error: 'Method not allowed' }, 405, 'no-store')
  }
  const headOnly = request.method === 'HEAD'
  const q = new URL(request.url).searchParams
  const latStr = q.get('lat')?.trim()
  const lonStr = q.get('lon')?.trim()
  const lat = latStr ? Number(latStr) : NaN
  const lon = lonStr ? Number(lonStr) : NaN
  if (!Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180) {
    return json({ error: 'Invalid lat/lon' }, 400, 'no-store', headOnly)
  }
  const radiusStr = q.get('radius_km')?.trim()
  const radiusRaw = radiusStr ? Number(radiusStr) : 25
  const radiusKm = Number.isFinite(radiusRaw) ? Math.max(5, Math.min(100, Math.round(radiusRaw))) : 25
  const daysStr = q.get('days')?.trim()
  const daysRaw = daysStr ? Number(daysStr) : 2
  const days = Number.isFinite(daysRaw) ? Math.max(1, Math.min(7, Math.round(daysRaw))) : 2

  const result = await queryFirmsHotspots(lat, lon, radiusKm, days, env?.FIRMS_MAP_KEY ?? process.env.FIRMS_MAP_KEY, fetchFn)
  const cc = !result.configured
    ? 'public, max-age=300, s-maxage=300'
    : result.degraded
      ? 'no-store'
      : 'public, max-age=120, s-maxage=600'
  return json(result, 200, cc, headOnly)
}
