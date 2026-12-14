import type { AirQualitySnapshot, AqiCategory, FloodSnapshot, WeatherSnapshot } from './types.js'

export const OPEN_METEO_WEATHER = 'https://api.open-meteo.com/v1/forecast'
export const OPEN_METEO_AQI = 'https://air-quality-api.open-meteo.com/v1/air-quality'
export const OPEN_METEO_FLOOD = 'https://flood-api.open-meteo.com/v1/flood'

export interface OpenMeteoForecastResponse {
  elevation?: number
  current?: {
    time?: string
    temperature_2m?: number
    relative_humidity_2m?: number
    apparent_temperature?: number
    precipitation?: number
    surface_pressure?: number
    pressure_msl?: number
    wind_speed_10m?: number
    wind_direction_10m?: number
    soil_moisture_0_to_7cm?: number
  }
  daily?: {
    time?: string[]
    precipitation_sum?: Array<number | null>
  }
}

export interface OpenMeteoAqiResponse {
  current?: {
    time?: string
    us_aqi?: number
    european_aqi?: number
    pm2_5?: number
    pm10?: number
    ozone?: number
    nitrogen_dioxide?: number
    dust?: number
    uv_index?: number
  }
}

export interface OpenMeteoFloodResponse {
  latitude?: number
  longitude?: number
  daily?: {
    time?: string[]
    river_discharge?: Array<number | null>
    river_discharge_median?: Array<number | null>
  }
}

export function weatherQueryUrl(lat: number, lon: number): string {
  return (
    `${OPEN_METEO_WEATHER}?latitude=${lat.toFixed(4)}&longitude=${lon.toFixed(4)}` +
    '&current=temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,surface_pressure,pressure_msl,wind_speed_10m,wind_direction_10m,soil_moisture_0_to_7cm' +
    '&daily=precipitation_sum&past_days=30&forecast_days=0&timezone=GMT'
  )
}

export function aqiQueryUrl(lat: number, lon: number): string {
  return (
    `${OPEN_METEO_AQI}?latitude=${lat.toFixed(4)}&longitude=${lon.toFixed(4)}` +
    '&current=us_aqi,european_aqi,pm2_5,pm10,ozone,nitrogen_dioxide,dust,uv_index&timezone=GMT'
  )
}

export function floodQueryUrl(lat: number, lon: number): string {
  return (
    `${OPEN_METEO_FLOOD}?latitude=${lat.toFixed(4)}&longitude=${lon.toFixed(4)}` +
    '&daily=river_discharge,river_discharge_median&past_days=7&forecast_days=3&timezone=GMT'
  )
}

export function aqiCategoryFor(usAqi: number | undefined): AqiCategory {
  if (usAqi === undefined || !Number.isFinite(usAqi) || usAqi <= 50) return 'Good'
  if (usAqi <= 100) return 'Moderate'
  if (usAqi <= 150) return 'Unhealthy (Sensitive)'
  if (usAqi <= 200) return 'Unhealthy'
  if (usAqi <= 300) return 'Very Unhealthy'
  return 'Hazardous'
}

const optNum = (v: unknown): number | undefined => (typeof v === 'number' && Number.isFinite(v) ? v : undefined)
const round1 = (v: number): number => Math.round(v * 10) / 10
const round2 = (v: number): number => Math.round(v * 100) / 100

/** Lists required synoptic/hydrologic weather fields absent from a parsed WeatherSnapshot. */
export function missingWeatherFields(w: WeatherSnapshot): string[] {
  const missing: string[] = []
  if (w.humidityPct === undefined) missing.push('humidity')
  if (w.windSpeedKmh === undefined) missing.push('wind')
  if (
    w.pressureMslHpa === undefined &&
    (w.surfacePressureHpa === undefined || w.elevationM === undefined || w.elevationM < 0)
  ) {
    missing.push('pressure')
  }
  if (w.precip7dMm === undefined) missing.push('precip7d')
  if (w.precip30dMm === undefined) missing.push('precip30d')
  return missing
}

const validPrecipWindowSum = (arr: Array<number | null>, windowLen: number): number | undefined => {
  if (arr.length < windowLen) return undefined
  const slice = arr.slice(-windowLen)
  const valid = slice.filter((n): n is number => typeof n === 'number' && Number.isFinite(n) && n >= 0)
  if (valid.length !== windowLen) return undefined
  return round1(valid.reduce((s, v) => s + v, 0))
}

export function parseWeatherResponse(raw: OpenMeteoForecastResponse): WeatherSnapshot | undefined {
  const c = raw?.current
  if (!c || typeof c.temperature_2m !== 'number' || !Number.isFinite(c.temperature_2m)) return undefined
  const rawDaily = Array.isArray(raw.daily?.precipitation_sum) ? raw.daily.precipitation_sum : []
  const precip30dMm = validPrecipWindowSum(rawDaily, 30)
  const precip7dMm = validPrecipWindowSum(rawDaily, 7)
  const observedAt = typeof c.time === 'string' && c.time.trim() ? c.time.trim() : undefined
  return {
    tempC: c.temperature_2m,
    apparentTempC: optNum(c.apparent_temperature),
    humidityPct: optNum(c.relative_humidity_2m),
    precipCurrentMm: optNum(c.precipitation),
    precip7dMm,
    precip30dMm,
    windSpeedKmh: optNum(c.wind_speed_10m),
    windDirDeg: optNum(c.wind_direction_10m),
    surfacePressureHpa: optNum(c.surface_pressure),
    pressureMslHpa: optNum(c.pressure_msl),
    soilMoisture: optNum(c.soil_moisture_0_to_7cm),
    elevationM: optNum(raw.elevation),
    ...(observedAt !== undefined ? { observedAt } : {}),
    source: 'open-meteo',
  }
}

export function parseAqiResponse(raw: OpenMeteoAqiResponse): AirQualitySnapshot | undefined {
  const c = raw?.current
  if (!c) return undefined
  const usAqi = optNum(c.us_aqi)
  const pm25 = optNum(c.pm2_5)
  if (usAqi === undefined && pm25 === undefined && optNum(c.european_aqi) === undefined) return undefined
  const observedAt = typeof c.time === 'string' && c.time.trim() ? c.time.trim() : undefined
  return {
    usAqi,
    europeanAqi: optNum(c.european_aqi),
    pm25,
    pm10: optNum(c.pm10),
    ozone: optNum(c.ozone),
    no2: optNum(c.nitrogen_dioxide),
    dust: optNum(c.dust),
    uvIndex: optNum(c.uv_index),
    category: aqiCategoryFor(usAqi),
    ...(observedAt !== undefined ? { observedAt } : {}),
    source: 'open-meteo-aqi',
  }
}

export function parseFloodResponse(raw: OpenMeteoFloodResponse): FloodSnapshot | undefined {
  const daily = raw?.daily
  const qArr = daily?.river_discharge ?? []
  const medArr = daily?.river_discharge_median ?? []
  const times = daily?.time
  if (!Array.isArray(qArr) || qArr.length < 3) return undefined
  if (times !== undefined && (!Array.isArray(times) || times.length !== qArr.length)) return undefined

  // With past_days=7&forecast_days=3, indices [-3..-1] hold today + 2-day GloFAS forecast horizon.
  const todayIdx = qArr.length - 3
  if (times) {
    for (let i = Math.max(1, todayIdx); i < times.length; i++) {
      const prevMs = Date.parse(String(times[i - 1] ?? ''))
      const currMs = Date.parse(String(times[i] ?? ''))
      if (!Number.isFinite(prevMs) || !Number.isFinite(currMs) || currMs <= prevMs) return undefined
    }
  }
  const forecastEntries = qArr
    .slice(todayIdx)
    .map((v, offset) => ({ v: optNum(v), idx: todayIdx + offset }))
    .filter((entry): entry is { v: number; idx: number } => entry.v !== undefined && entry.v >= 0)
  if (forecastEntries.length === 0) return undefined

  const currentEntry = forecastEntries[0]
  let peakEntry = forecastEntries[0]
  for (const entry of forecastEntries) {
    if (entry.v > peakEntry.v) peakEntry = entry
  }

  const riverDischargeM3s = round2(currentEntry.v)
  const riverDischargeMax3dM3s = round2(peakEntry.v)

  const medAtPeak = optNum(medArr[peakEntry.idx])
  const medAtCurrent = optNum(medArr[currentEntry.idx])
  const validMeds = medArr.filter((v): v is number => typeof v === 'number' && Number.isFinite(v) && v >= 0)
  const rawMedian = medAtPeak ?? medAtCurrent ?? (validMeds.length > 0 ? validMeds[validMeds.length - 1] : undefined)
  const riverDischargeMedianM3s = rawMedian !== undefined && rawMedian >= 0 ? round2(rawMedian) : undefined

  const dischargeAnomalyRatio =
    riverDischargeMedianM3s === undefined
      ? undefined
      : riverDischargeMedianM3s > 0
        ? round2(riverDischargeMax3dM3s / riverDischargeMedianM3s)
        : riverDischargeMax3dM3s > 0
          ? round2(riverDischargeMax3dM3s / 0.5)
          : 1

  const timeAt = (idx: number) =>
    times && typeof times[idx] === 'string' && times[idx].trim() ? times[idx].trim() : undefined
  const observedAt = timeAt(currentEntry.idx) ?? timeAt(peakEntry.idx)

  return {
    riverDischargeM3s,
    riverDischargeMax3dM3s,
    riverDischargeMedianM3s,
    dischargeAnomalyRatio,
    ...(observedAt !== undefined ? { observedAt } : {}),
    source: 'open-meteo-glofas',
  }
}
