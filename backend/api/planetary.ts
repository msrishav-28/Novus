import {
  KIND_CODES,
  climateIndicators,
  fetchAllPlanetaryHazards,
  filterHazardsNear,
  type PlanetaryHazardEvent,
} from '../../shared/monitoring/planetary.js'

interface PlanetaryHazardWithCode extends PlanetaryHazardEvent {
  code: string
}

interface NearbyHazardWithCode extends PlanetaryHazardWithCode {
  distanceKm: number
}

function json(body: unknown, status = 200, cacheControl = 'no-store', headOnly = false): Response {
  return new Response(headOnly ? null : JSON.stringify(body), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': cacheControl,
      'x-content-type-options': 'nosniff',
    },
  })
}

function parseFiniteNumber(raw: string | null): number | undefined {
  if (raw === null || raw.trim() === '') return undefined
  const n = Number(raw)
  return Number.isFinite(n) ? n : undefined
}

function clampInt(raw: string | null, min: number, max: number, fallback: number): number {
  const n = parseFiniteNumber(raw)
  if (n === undefined) return fallback
  return Math.max(min, Math.min(max, Math.round(n)))
}

function withCode(h: PlanetaryHazardEvent): PlanetaryHazardWithCode {
  return { ...h, code: KIND_CODES[h.kind] }
}

export async function handlePlanetary(
  request: Request,
  fetchFn: typeof fetch = fetch,
): Promise<Response> {
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    return new Response(JSON.stringify({ error: 'Method not allowed' }), {
      status: 405,
      headers: {
        'content-type': 'application/json; charset=utf-8',
        'cache-control': 'no-store',
        allow: 'GET, HEAD',
      },
    })
  }

  const headOnly = request.method === 'HEAD'
  const q = new URL(request.url).searchParams
  const latRaw = q.get('lat')
  const lonRaw = q.get('lon')
  const hasLat = latRaw !== null && latRaw.trim() !== ''
  const hasLon = lonRaw !== null && lonRaw.trim() !== ''
  if (hasLat !== hasLon) {
    return json({ error: 'lat and lon must be provided together' }, 400, 'no-store', headOnly)
  }

  let lat: number | undefined
  let lon: number | undefined
  if (hasLat && hasLon) {
    lat = parseFiniteNumber(latRaw)
    lon = parseFiniteNumber(lonRaw)
    if (
      lat === undefined ||
      lon === undefined ||
      lat < -90 ||
      lat > 90 ||
      lon < -180 ||
      lon > 180
    ) {
      return json({ error: 'Invalid coordinates' }, 400, 'no-store', headOnly)
    }
  }

  const radiusKm = clampInt(q.get('radius_km'), 5, 2000, 500)
  const limit = clampInt(q.get('limit'), 1, 500, 100)
  const includeIndicators = q.get('include_indicators') !== '0'

  const { hazards, sourceOk } = await fetchAllPlanetaryHazards(fetchFn)
  const allWithIndicators = includeIndicators ? [...hazards, ...climateIndicators()] : [...hazards]

  allWithIndicators.sort((a, b) => {
    if (b.severity !== a.severity) return b.severity - a.severity
    return b.observedAt - a.observedAt
  })

  const hazardsOut: PlanetaryHazardWithCode[] = allWithIndicators.slice(0, limit).map(withCode)

  const nearby: NearbyHazardWithCode[] =
    lat !== undefined && lon !== undefined
      ? filterHazardsNear(allWithIndicators, lat, lon, radiusKm)
          .slice(0, 25)
          .map((h) => ({
            ...h,
            code: KIND_CODES[h.kind],
            distanceKm: Math.round(h.distanceKm * 10) / 10,
          }))
      : []

  const cacheControl = sourceOk.USGS || sourceOk.EONET ? 'public, max-age=60, s-maxage=300' : 'no-store'

  return json(
    {
      hazards: hazardsOut,
      nearby,
      sourceOk,
      generatedAt: Date.now(),
    },
    200,
    cacheControl,
    headOnly,
  )
}

