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
import { buildDeterministicInsight, buildEvidenceBundle, extractCitationIds, verifyCitations } from '@shared/monitoring/evidence'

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

export interface AnalyzeEdgeReport { report: MonitoringReport }
export type GeeLayer = 'temperature' | 'fire' | 'vegetation' | 'warming' | 'ozone'
export interface GeeTileOverlay { layer: GeeLayer; configured: boolean; tileUrlTemplate: string | null }

export async function fetchAnalyzeEdge(lat: number, lon: number, signal?: AbortSignal): Promise<AnalyzeEdgeReport | null> {
  try {
    const response = await fetch(`/api/analyze?lat=${lat.toFixed(4)}&lon=${lon.toFixed(4)}&radius_km=25`, { signal })
    if (!response.ok || !response.headers.get('content-type')?.toLowerCase().includes('application/json')) return null
    const body: unknown = await response.json()
    if (!body || typeof body !== 'object' || !('report' in body) || !body.report || typeof body.report !== 'object') return null
    return body as AnalyzeEdgeReport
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
  const needsFirms = typeof report?.firmsCount !== 'number'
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
  const firms = report && typeof report.firmsCount === 'number'
    ? { configured: true, count: report.firmsCount, hotspots: [] }
    : fallbackFirms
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
