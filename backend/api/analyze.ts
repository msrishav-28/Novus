/**
 * GET /api/analyze?lat=..&lon=..&radius_km=25
 * Unified edge aggregator: Open-Meteo Forecast + AQI + Copernicus GloFAS Flood +
 * Element 84 Earth Search STAC (Sentinel-2 optical & Sentinel-1 SAR) + NASA FIRMS NOAA-20/21 +
 * Rothfusz Heat Index + IPCC Tier-1 exposure + [E1..E7] Evidence Bundle.
 */
import { assessImpact } from '../../shared/monitoring/impact.js'
import { assessMonitoring } from '../../shared/monitoring/hazards.js'
import { buildDeterministicInsight, buildEvidenceBundle } from '../../shared/monitoring/evidence.js'
import type { MonitoringCapture } from '../../shared/monitoring/types.js'
import {
  aqiQueryUrl,
  floodQueryUrl,
  parseAqiResponse,
  parseFloodResponse,
  parseWeatherResponse,
  weatherQueryUrl,
  type OpenMeteoAqiResponse,
  type OpenMeteoFloodResponse,
  type OpenMeteoForecastResponse,
} from '../../shared/monitoring/weatherAndAir.js'
import { FIRMS_SENSORS, queryFirmsHotspots, splitAntimeridianBboxes } from './firms.js'

export const ES_STAC_SEARCH = 'https://earth-search.aws.element84.com/v1/search'
const STAC_WINDOW_DAYS = 7
const STAC_BBOX_HALF_DEG = 0.15
const STAC_LIMIT = 24
const STAC_TIMEOUT_MS = 4000
const GEO_WATCHER_SUB_LONS = [-75.2, -137.0, 140.7, 0, 45.5] as const
const EARTH_RADIUS_KM = 6371
const GEO_RADIUS_KM = 42_164

/** Count operational geostationary weather satellites above the horizon (>0° elevation) at (lat, lon). */
export function countGeoWatchers(lat: number, lon: number): number {
  const rad = Math.PI / 180
  const horizonCos = EARTH_RADIUS_KM / GEO_RADIUS_KM
  let count = 0
  for (const subLon of GEO_WATCHER_SUB_LONS) {
    const cosC = Math.cos(lat * rad) * Math.cos((lon - subLon) * rad)
    if (cosC > horizonCos) count++
  }
  return count
}

export interface StacCoverageResult {
  captures: MonitoringCapture[]
  opticalScenes: number
  clearOpticalScenes: number
  cloudCoverPct?: number
  radarScenes: number
  stacVerified: boolean
}

const json = (body: unknown, status = 200, cc = 'public, max-age=60, s-maxage=600', headOnly = false) =>
  new Response(headOnly ? null : JSON.stringify(body), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': cc,
      'x-content-type-options': 'nosniff',
    },
  })

const clampInt = (raw: string | null, lo: number, hi: number, fallback = 0) => {
  const trimmed = raw?.trim()
  if (!trimmed) return fallback
  const n = Number(trimmed)
  return Number.isFinite(n) ? Math.max(lo, Math.min(hi, Math.round(n))) : fallback
}

async function fetchJsonSafe<T>(url: string, fetchFn: typeof fetch): Promise<T | undefined> {
  try {
    const res = await fetchFn(url, { signal: AbortSignal.timeout(5000) })
    if (!res.ok) return undefined
    return (await res.json()) as T
  } catch {
    return undefined
  }
}

interface StacFeature {
  id?: unknown
  collection?: unknown
  properties?: Record<string, unknown>
}

export async function fetchStacCoverage(
  lat: number,
  lon: number,
  fetchFn: typeof fetch = fetch,
  nowMs = Date.now(),
): Promise<StacCoverageResult> {
  const empty: StacCoverageResult = {
    captures: [],
    opticalScenes: 0,
    clearOpticalScenes: 0,
    cloudCoverPct: undefined,
    radarScenes: 0,
    stacVerified: false,
  }
  const boxes = splitAntimeridianBboxes(
    lon - STAC_BBOX_HALF_DEG,
    lat - STAC_BBOX_HALF_DEG,
    lon + STAC_BBOX_HALF_DEG,
    lat + STAC_BBOX_HALF_DEG,
  )
  const isoNoMs = (ms: number) => new Date(ms).toISOString().replace(/\.\d{3}Z$/, 'Z')
  const datetime = `${isoNoMs(nowMs - STAC_WINDOW_DAYS * 86_400_000)}/${isoNoMs(nowMs)}`

  try {
    const pages = await Promise.all(
      boxes.map(async (bbox) => {
        const res = await fetchFn(ES_STAC_SEARCH, {
          method: 'POST',
          headers: {
            'content-type': 'application/json',
            accept: 'application/geo+json, application/json',
          },
          body: JSON.stringify({
            collections: ['sentinel-2-l2a', 'sentinel-1-grd'],
            bbox,
            datetime,
            limit: STAC_LIMIT,
          }),
          signal: AbortSignal.timeout(STAC_TIMEOUT_MS),
        })
        if (!res.ok) return null
        const data = (await res.json()) as { features?: unknown }
        return data && Array.isArray(data.features) ? data.features : null
      }),
    )
    if (pages.some((p) => p === null)) return empty

    const captures: MonitoringCapture[] = []
    const seenIds = new Set<string>()
    let opticalScenes = 0
    let clearOpticalScenes = 0
    let radarScenes = 0
    const clouds: number[] = []

    for (const raw of pages.flat()) {
      if (!raw || typeof raw !== 'object') continue
      const f = raw as StacFeature
      const id = typeof f.id === 'string' && f.id ? f.id : undefined
      if (id) {
        if (seenIds.has(id)) continue
        seenIds.add(id)
      }
      const props = f.properties && typeof f.properties === 'object' ? f.properties : {}
      const col = typeof f.collection === 'string' ? f.collection : typeof props.collection === 'string' ? props.collection : ''
      if (col === 'sentinel-2-l2a' || col === 'sentinel-2-c1-l2a') {
        const rawCloud = props['eo:cloud_cover']
        const cloud =
          typeof rawCloud === 'number' && Number.isFinite(rawCloud)
            ? Math.max(0, Math.min(100, Math.round(rawCloud * 10) / 10))
            : undefined
        opticalScenes++
        if (cloud !== undefined) {
          clouds.push(cloud)
          if (cloud < 25) clearOpticalScenes++
        }
        captures.push({
          collection: 'sentinel-2-l2a',
          ...(cloud !== undefined ? { cloudCoverPct: cloud } : {}),
        })
      } else if (col === 'sentinel-1-grd' || col === 'sentinel-1-rtc') {
        radarScenes++
        captures.push({ collection: 'sentinel-1-rtc' })
      }
    }

    const cloudCoverPct = clouds.length
      ? Math.round((clouds.reduce((s, v) => s + v, 0) / clouds.length) * 10) / 10
      : undefined

    return {
      captures,
      opticalScenes,
      clearOpticalScenes,
      cloudCoverPct,
      radarScenes,
      stacVerified: true,
    }
  } catch {
    return empty
  }
}

export async function handleAnalyze(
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
    return json({ error: 'Invalid coordinates' }, 400, 'no-store', headOnly)
  }

  const radiusKm = clampInt(q.get('radius_km'), 5, 100, 25)
  const outLatRaw = Math.round(lat * 10000) / 10000
  const outLonRaw = Math.round(lon * 10000) / 10000
  const outLat = outLatRaw === 0 ? 0 : outLatRaw
  const outLon = outLonRaw === 0 ? 0 : outLonRaw
  // Canonicalize placeLabel from rounded coords (ignores untrusted place query strings to prevent cache poisoning).
  const placeLabel = `${outLat.toFixed(2)}, ${outLon.toFixed(2)}`

  const [wRaw, aRaw, fRaw, firms, stac] = await Promise.all([
    fetchJsonSafe<OpenMeteoForecastResponse>(weatherQueryUrl(lat, lon), fetchFn),
    fetchJsonSafe<OpenMeteoAqiResponse>(aqiQueryUrl(lat, lon), fetchFn),
    fetchJsonSafe<OpenMeteoFloodResponse>(floodQueryUrl(lat, lon), fetchFn),
    queryFirmsHotspots(lat, lon, radiusKm, 2, env?.FIRMS_MAP_KEY ?? process.env.FIRMS_MAP_KEY, fetchFn),
    fetchStacCoverage(lat, lon, fetchFn),
  ])

  const weather = wRaw ? parseWeatherResponse(wRaw) : undefined
  const air = aRaw ? parseAqiResponse(aRaw) : undefined
  const flood = fRaw ? parseFloodResponse(fRaw) : undefined
  const firmsAllFailed = firms.degraded && firms.sensorsFailed.length === FIRMS_SENSORS.length && firms.count === 0
  const firmsHotspotsCount = firms.configured && !firmsAllFailed ? firms.count : undefined
  // Derive geoWatchers deterministically only when STAC inventory is verified (never from untrusted query params).
  const geoWatchers = stac.stacVerified ? countGeoWatchers(lat, lon) : 0

  const report = assessMonitoring({
    weather,
    air,
    flood,
    captures: stac.captures,
    geoWatchers,
    lat,
    firmsHotspotsCount,
  })
  const impact = assessImpact(report, radiusKm)
  report.impact = impact
  const evidenceBundle = buildEvidenceBundle(report, placeLabel, lat, lon, firms.hotspots)
  report.evidenceBundle = evidenceBundle
  const insight = buildDeterministicInsight(placeLabel, report, evidenceBundle)

  const cc = weather ? 'public, max-age=60, s-maxage=600' : 'no-store'

  return json(
    {
      placeLabel,
      lat: outLat,
      lon: outLon,
      radiusKm,
      report,
      impact,
      evidenceBundle,
      insight,
      firmsConfigured: firms.configured,
      firmsDegraded: firms.degraded,
      firmsSensorsFailed: firms.sensorsFailed,
      hotspots: firms.hotspots,
      freshness: {
        weatherObservedAt: weather?.observedAt ?? null,
        aqiObservedAt: air?.observedAt ?? null,
        floodObservedAt: flood?.observedAt ?? null,
        stacVerified: stac.stacVerified,
      },
    },
    200,
    cc,
    headOnly,
  )
}
