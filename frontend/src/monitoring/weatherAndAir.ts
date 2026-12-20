/**
 * Live weather, soil moisture, elevation, air quality (Open-Meteo), Copernicus GloFAS river
 * discharge, and optional NASA FIRMS NOAA-20/21 thermal detections (/api/firms).
 * Fails cleanly to `undefined` / unconfigured when offline.
 */
import { fetchJson } from '@/imagery/net'
import {
  aqiCategoryFor,
  aqiQueryUrl,
  floodQueryUrl,
  missingWeatherFields,
  OPEN_METEO_AQI,
  OPEN_METEO_FLOOD,
  OPEN_METEO_WEATHER,
  type OpenMeteoAqiResponse,
  type OpenMeteoFloodResponse,
  type OpenMeteoForecastResponse,
  parseAqiResponse,
  parseFloodResponse,
  parseWeatherResponse,
  weatherQueryUrl,
} from '@shared/monitoring/weatherAndAir'
import type {
  AirQualitySnapshot,
  FirmsHotspot,
  FloodSnapshot,
  MonitoringInsight,
  MonitoringReport,
  WeatherSnapshot,
} from '@shared/monitoring/types'
import { buildDeterministicInsight, buildEvidenceBundle, extractCitationIds, validateMonitoringReport, verifyCitations } from '@shared/monitoring/evidence'

export {
  aqiCategoryFor,
  aqiQueryUrl,
  floodQueryUrl,
  missingWeatherFields,
  OPEN_METEO_AQI,
  OPEN_METEO_FLOOD,
  OPEN_METEO_WEATHER,
  parseAqiResponse,
  parseFloodResponse,
  parseWeatherResponse,
  weatherQueryUrl,
}

export interface FirmsConditions {
  configured: boolean
  count: number
  hotspots: FirmsHotspot[]
  degraded?: boolean
  sensorsFailed?: string[]
}

export interface EnvironmentalConditions {
  report?: MonitoringReport
  weather?: WeatherSnapshot
  air?: AirQualitySnapshot
  flood?: FloodSnapshot
  firms?: FirmsConditions
}

export interface AnalyzeEdgeReport {
  report: MonitoringReport
  firmsConfigured?: boolean
  firmsDegraded?: boolean
  firmsSensorsFailed?: string[]
  hotspots?: FirmsHotspot[]
}
export type GeeLayer = 'temperature' | 'fire' | 'vegetation' | 'warming' | 'ozone'
export interface GeeTileOverlay { layer: GeeLayer; configured: boolean; tileUrlTemplate: string | null }

function sanitizeEdgeHotspots(raw: unknown): FirmsHotspot[] | undefined {
  if (!Array.isArray(raw)) return undefined
  const out: FirmsHotspot[] = []
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue
    const h = item as Partial<FirmsHotspot>
    if (
      typeof h.lat === 'number' &&
      Number.isFinite(h.lat) &&
      typeof h.lon === 'number' &&
      Number.isFinite(h.lon) &&
      typeof h.frpMw === 'number' &&
      Number.isFinite(h.frpMw)
    ) {
      out.push({
        lat: h.lat,
        lon: h.lon,
        brightnessK: typeof h.brightnessK === 'number' && Number.isFinite(h.brightnessK) ? h.brightnessK : 0,
        frpMw: h.frpMw,
        confidence: h.confidence === 'low' || h.confidence === 'high' ? h.confidence : 'nominal',
        satellite: h.satellite === 'NOAA-21' ? 'NOAA-21' : 'NOAA-20',
        acqDate: typeof h.acqDate === 'string' ? h.acqDate : '',
        acqTime: typeof h.acqTime === 'string' ? h.acqTime : '',
        distanceKm: typeof h.distanceKm === 'number' && Number.isFinite(h.distanceKm) ? h.distanceKm : 0,
      })
    }
  }
  return out
}

export async function fetchAnalyzeEdge(lat: number, lon: number, signal?: AbortSignal): Promise<AnalyzeEdgeReport | null> {
  try {
    const response = await fetch(`/api/analyze?lat=${lat.toFixed(4)}&lon=${lon.toFixed(4)}&radius_km=25`, { signal })
    if (!response.ok || !response.headers.get('content-type')?.toLowerCase().includes('application/json')) return null
    const body: unknown = await response.json()
    if (!body || typeof body !== 'object' || !('report' in body)) return null
    const rec = body as Record<string, unknown>
    const report = validateMonitoringReport(rec.report)
    if (!report) return null
    const hotspots = sanitizeEdgeHotspots(rec.hotspots)
    return {
      report,
      ...(typeof rec.firmsConfigured === 'boolean' ? { firmsConfigured: rec.firmsConfigured } : {}),
      ...(typeof rec.firmsDegraded === 'boolean' ? { firmsDegraded: rec.firmsDegraded } : {}),
      ...(Array.isArray(rec.firmsSensorsFailed)
        ? { firmsSensorsFailed: rec.firmsSensorsFailed.filter((s): s is string => typeof s === 'string') }
        : {}),
      ...(hotspots ? { hotspots } : {}),
    }
  } catch { return null }
}

export async function fetchGeeTileOverlay(layer: GeeLayer, signal?: AbortSignal): Promise<GeeTileOverlay | null> {
  try {
    const response = await fetch(`/api/gee-tiles?layer=${encodeURIComponent(layer)}`, { signal })
    if (!response.ok || !response.headers.get('content-type')?.toLowerCase().includes('application/json')) return null
    const body: unknown = await response.json()
    if (!body || typeof body !== 'object') return null
    const value = body as Partial<GeeTileOverlay>
    if (value.layer !== layer || typeof value.configured !== 'boolean') return null
    return { layer, configured: value.configured, tileUrlTemplate: typeof value.tileUrlTemplate === 'string' ? value.tileUrlTemplate : null }
  } catch { return null }
}

export async function fetchEnvironmentalConditions(lat: number, lon: number, signal?: AbortSignal): Promise<EnvironmentalConditions> {
  const firmsUrl = `/api/firms?lat=${lat.toFixed(4)}&lon=${lon.toFixed(4)}&radius_km=25&days=2`
  const edge = await fetchAnalyzeEdge(lat, lon, signal)
  const report = edge?.report
  const needsWeather = !report?.weather
  const needsAir = !report?.air
  const needsFlood = !report?.flood
  const needsFirms = typeof report?.firmsCount !== 'number' || (report.firmsCount > 0 && edge?.hotspots === undefined)
  const [wRes, aRes, flRes, fRes] = await Promise.allSettled([
    needsWeather ? fetchJson<OpenMeteoForecastResponse>(weatherQueryUrl(lat, lon), { signal, timeoutMs: 4500 }) : Promise.resolve(undefined),
    needsAir ? fetchJson<OpenMeteoAqiResponse>(aqiQueryUrl(lat, lon), { signal, timeoutMs: 4500 }) : Promise.resolve(undefined),
    needsFlood ? fetchJson<OpenMeteoFloodResponse>(floodQueryUrl(lat, lon), { signal, timeoutMs: 4500 }) : Promise.resolve(undefined),
    needsFirms ? fetchJson<FirmsConditions>(firmsUrl, { signal, timeoutMs: 3000 }) : Promise.resolve(undefined),
  ])

  const fallbackFirms =
    fRes.status === 'fulfilled' && fRes.value && typeof fRes.value.count === 'number'
      ? fRes.value
      : undefined
  const firms =
    fallbackFirms ??
    (report && typeof report.firmsCount === 'number'
      ? {
          configured: edge?.firmsConfigured ?? true,
          count: report.firmsCount,
          hotspots: edge?.hotspots ?? [],
          ...(edge?.firmsDegraded !== undefined ? { degraded: edge.firmsDegraded } : {}),
          ...(edge?.firmsSensorsFailed ? { sensorsFailed: edge.firmsSensorsFailed } : {}),
        }
      : undefined)
  const weather = report?.weather ?? (wRes.status === 'fulfilled' && wRes.value ? parseWeatherResponse(wRes.value) : undefined)
  const air = report?.air ?? (aRes.status === 'fulfilled' && aRes.value ? parseAqiResponse(aRes.value) : undefined)
  const flood = report?.flood ?? (flRes.status === 'fulfilled' && flRes.value ? parseFloodResponse(flRes.value) : undefined)

  return {
    report,
    weather,
    air,
    flood,
    firms,
  }
}

export async function fetchAiBrief(
  placeLabel: string,
  lat: number,
  lon: number,
  report: MonitoringReport,
  signal?: AbortSignal,
): Promise<MonitoringInsight> {
  const bundle = report.evidenceBundle?.length ? report.evidenceBundle : buildEvidenceBundle(report, placeLabel, lat, lon)
  const fallback = buildDeterministicInsight(placeLabel, report, bundle)
  try {
    const res = await fetch('/api/insights', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ placeLabel, lat, lon, report }),
      signal,
    })
    if (!res.ok) return fallback
    const data = (await res.json()) as Partial<MonitoringInsight>
    if (typeof data.summary === 'string' && data.summary.trim() && data.verified) {
      const validIds = new Set(bundle.map((e) => e.id))
      const cited = extractCitationIds(data.summary)
      if (!cited.length || cited.some((id) => !validIds.has(id))) {
        return fallback
      }
      if (!verifyCitations(data.summary, bundle, report.observability.opticalAbstained)) {
        return fallback
      }
      if (Array.isArray(data.citedIds) && data.citedIds.some((id) => typeof id !== 'string' || !validIds.has(id))) {
        return fallback
      }
      return {
        summary: data.summary,
        citedIds: cited,
        source: data.source === 'gemini' ? 'gemini' : 'deterministic',
        verified: true,
        abstainedOptical: !!data.abstainedOptical,
      }
    }
    return fallback
  } catch {
    return fallback
  }
}
