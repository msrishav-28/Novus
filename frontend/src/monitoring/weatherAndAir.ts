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
  weather?: WeatherSnapshot
  air?: AirQualitySnapshot
  flood?: FloodSnapshot
  firms?: FirmsConditions
}

export async function fetchEnvironmentalConditions(lat: number, lon: number, signal?: AbortSignal): Promise<EnvironmentalConditions> {
  const firmsUrl = `/api/firms?lat=${lat.toFixed(4)}&lon=${lon.toFixed(4)}&radius_km=25&days=2`
  const [wRes, aRes, flRes, fRes] = await Promise.allSettled([
    fetchJson<OpenMeteoForecastResponse>(weatherQueryUrl(lat, lon), { signal, timeoutMs: 4500 }),
    fetchJson<OpenMeteoAqiResponse>(aqiQueryUrl(lat, lon), { signal, timeoutMs: 4500 }),
    fetchJson<OpenMeteoFloodResponse>(floodQueryUrl(lat, lon), { signal, timeoutMs: 4500 }),
    fetchJson<FirmsConditions>(firmsUrl, { signal, timeoutMs: 3000 }),
  ])

  const firms =
    fRes.status === 'fulfilled' && fRes.value && typeof fRes.value.count === 'number'
      ? fRes.value
      : undefined

  return {
    weather: wRes.status === 'fulfilled' ? parseWeatherResponse(wRes.value) : undefined,
    air: aRes.status === 'fulfilled' ? parseAqiResponse(aRes.value) : undefined,
    flood: flRes.status === 'fulfilled' ? parseFloodResponse(flRes.value) : undefined,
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
