/**
 * Deterministic, physically-grounded multi-hazard risk scoring derived strictly from
 * live atmospheric/soil/hydrologic measurements, active thermal hotspots, and verified satellite imagery coverage.
 * No synthetic ML training or placeholder numbers.
 */
import type {
  AirQualitySnapshot,
  FloodSnapshot,
  HazardAssessment,
  HazardId,
  MonitoringCapture,
  MonitoringReport,
  ObservabilityAssessment,
  RiskLevel,
  TrustTier,
  WeatherSnapshot,
} from './types.js'
import { missingWeatherFields } from './weatherAndAir.js'

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v))
const round1 = (v: number) => Math.round(v * 10) / 10
const round2 = (v: number) => Math.round(v * 100) / 100

export const HAZARD_LABELS: Record<HazardId, string> = {
  wildfire: 'Wildfire',
  flood: 'Flood',
  heatwave: 'Heat Stress',
  landslide: 'Runoff & Saturation',
  cyclone: 'Storm & Pressure',
}

export const HAZARD_LIMITATIONS: Record<HazardId, string> = {
  wildfire:
    'FWI-inspired weather/fuel danger screen (not full CFFDRS); measures weather/fuel danger potential, not human ignition probability.',
  flood: 'Situational GloFAS/terrain screening; omits local levees & storm drains.',
  heatwave: 'Rothfusz apparent-heat screening; excludes indoor cooling & urban microclimates.',
  landslide: 'Susceptibility screen from rainfall, soil & relief (~1 km, not NASA LHASA 2.0); excludes seismic triggers.',
  cyclone: 'Synoptic sea-level barometric & 10 m wind screen; excludes convective gusts.',
}

export function riskLevelFor(score: number): RiskLevel {
  if (score >= 75) return 'EXTREME'
  if (score >= 50) return 'HIGH'
  if (score >= 25) return 'MODERATE'
  return 'LOW'
}

/**
 * Rothfusz Heat Index regression (NOAA / NWS), valid above 26.7°C and 40% RH;
 * smoothly falls back to apparent/ambient temperature below threshold.
 */
export function rothfuszHeatIndexC(tempC: number, humidityPct: number): number {
  const rh = clamp(humidityPct, 0, 100)
  if (tempC < 26.7 || rh < 40) return round1(tempC)
  const tf = tempC * 1.8 + 32
  const hiF =
    -42.379 +
    2.04901523 * tf +
    10.14333127 * rh -
    0.22475541 * tf * rh -
    0.00683783 * tf * tf -
    0.05481717 * rh * rh +
    0.00122874 * tf * tf * rh +
    0.00085282 * tf * rh * rh -
    0.00000199 * tf * tf * rh * rh
  return round1((hiF - 32) / 1.8)
}

export interface MonitoringInput {
  weather?: WeatherSnapshot
  air?: AirQualitySnapshot
  flood?: FloodSnapshot
  captures: MonitoringCapture[]
  geoWatchers: number
  lat?: number
  firmsHotspotsCount?: number
}

const isOptical = (c: MonitoringCapture) => c.collection === 'sentinel-2-l2a' || c.collection === 'landsat-c2-l2'
const isRadar = (c: MonitoringCapture) => c.collection === 'sentinel-1-rtc'

type ClimateBand = 'boreal' | 'temperate' | 'subtropical-arid' | 'tropical'

function climateBandFor(absLat: number): { band: ClimateBand; tempFloorC: number; fwiExtremeRef: number } {
  if (absLat >= 52) return { band: 'boreal', tempFloorC: 10, fwiExtremeRef: 26 }
  if (absLat >= 36) return { band: 'temperate', tempFloorC: 14, fwiExtremeRef: 35 }
  if (absLat >= 18) return { band: 'subtropical-arid', tempFloorC: 18, fwiExtremeRef: 40 }
  return { band: 'tropical', tempFloorC: 19, fwiExtremeRef: 32 }
}

/**
 * Standard atmosphere hypsometric conversion to sea-level pressure for any known non-negative elevation.
 * Returns undefined when both pressureMslHpa and elevationM are absent so uncalibrated surface pressure
 * is never misclassified as a barometric cyclone deficit.
 */
export function seaLevelPressureHpa(weather: WeatherSnapshot): number | undefined {
  if (weather.pressureMslHpa !== undefined) return weather.pressureMslHpa
  if (weather.surfacePressureHpa === undefined) return undefined
  if (weather.elevationM === undefined || weather.elevationM < 0) return undefined
  const elev = Math.min(weather.elevationM, 6000)
  return round1(weather.surfacePressureHpa * Math.pow(1 - (0.0065 * elev) / 288.15, -5.255))
}

export function computeTrustTier(input: {
  weather?: WeatherSnapshot
  air?: AirQualitySnapshot
  observability: ObservabilityAssessment
  coverage: MonitoringReport['coverage']
}): TrustTier {
  if (!input.weather) return 'Limited'
  if (missingWeatherFields(input.weather).length > 0 || input.observability.status === 'cloud-blind') return 'Limited'
  if (
    input.air !== undefined &&
    input.observability.status === 'clear' &&
    (input.coverage.clearOpticalScenes > 0 || input.coverage.radarScenes > 0)
  ) {
    return 'High'
  }
  return 'Moderate'
}

function computeGlofasSurge(flood?: FloodSnapshot): number | undefined {
  if (flood?.dischargeAnomalyRatio === undefined) return undefined
  return clamp((flood.dischargeAnomalyRatio - 1.2) * 26, 0, 100) * clamp(flood.riverDischargeMax3dM3s / 25, 0.25, 1)
}

export const pickDominantHazard = (hazards: readonly HazardAssessment[]): HazardAssessment =>
  hazards.reduce((best, h) => (h.score > best.score || (h.score === best.score && h.confidence > best.confidence) ? h : best), hazards[0])

export function assessObservability(
  opticalScenes: number,
  clearOpticalScenes: number,
  radarScenes: number,
  cloudCoverAvgPct: number | undefined,
): ObservabilityAssessment {
  if (opticalScenes === 0) {
    if (radarScenes > 0) {
      return {
        status: 'sar-only',
        cloudCoverAvgPct: undefined,
        opticalAbstained: true,
        reason: `No optical captures in window — surface visibility relies on ${radarScenes} Sentinel-1 SAR radar pass${radarScenes === 1 ? '' : 'es'}.`,
      }
    }
    return {
      status: 'no-optical',
      cloudCoverAvgPct: undefined,
      opticalAbstained: true,
      reason: 'No optical or SAR satellite captures indexed in search window — optical surface assessment abstained.',
    }
  }
  if (clearOpticalScenes === 0 || (cloudCoverAvgPct ?? 100) > 40) {
    const cloudDesc =
      cloudCoverAvgPct !== undefined
        ? `${cloudCoverAvgPct}% mean cloud${cloudCoverAvgPct > 40 ? ' (>40% limit)' : ''}`
        : 'cloud cover unverified'
    const prefix = clearOpticalScenes === 0 ? `0 clear optical frames (${cloudDesc})` : `Optical cloud cover ${cloudDesc}`
    if (radarScenes > 0) {
      return {
        status: 'sar-fallback',
        cloudCoverAvgPct,
        opticalAbstained: true,
        reason: `${prefix} — surface visibility relies on ${radarScenes} Sentinel-1 SAR radar pass${radarScenes === 1 ? '' : 'es'}.`,
      }
    }
    return {
      status: 'cloud-blind',
      cloudCoverAvgPct,
      opticalAbstained: true,
      reason: `${prefix} — optical surface assessment abstained.`,
    }
  }
  if (cloudCoverAvgPct !== undefined && cloudCoverAvgPct > 30) {
    return { status: 'partial-cloud', cloudCoverAvgPct, opticalAbstained: false }
  }
  return { status: 'clear', cloudCoverAvgPct, opticalAbstained: false }
}

export function assessMonitoring({ weather, air, flood, captures, geoWatchers, lat, firmsHotspotsCount }: MonitoringInput): MonitoringReport {
  const optical = captures.filter(isOptical)
  const clearOptical = optical.filter((c) => c.spot === 'clear' || (c.spot === undefined && (c.cloudCoverPct ?? 101) < 25))
  const radar = captures.filter(isRadar)
  const clouds = optical.map((c) => c.cloudCoverPct).filter((n): n is number => typeof n === 'number' && Number.isFinite(n))
  const cloudCoverAvgPct = clouds.length ? round1(clouds.reduce((s, n) => s + n, 0) / clouds.length) : undefined

  const coverage = {
    opticalScenes: optical.length,
    clearOpticalScenes: clearOptical.length,
    radarScenes: radar.length,
    geoWatchers,
    cloudCoverAvgPct,
  }
  const observability = assessObservability(optical.length, clearOptical.length, radar.length, cloudCoverAvgPct)

  const hasAir = air !== undefined
  const hasFlood = flood !== undefined
  const hasImagery = optical.length > 0 || radar.length > 0 || geoWatchers > 0
  const firmsBoost = firmsHotspotsCount && firmsHotspotsCount > 0 ? clamp(firmsHotspotsCount * 12, 10, 35) : 0
  const glofasSurge = computeGlofasSurge(flood)

  if (!weather) {
    const hasFirmsSignal = firmsHotspotsCount !== undefined && firmsHotspotsCount > 0
    const hasGlofasSignal = glofasSurge !== undefined
    const hasDirectHazardFeed = hasFirmsSignal || hasGlofasSignal
    const dataQuality: MonitoringReport['dataQuality'] = hasDirectHazardFeed ? 'partial' : hasImagery ? 'imagery-only' : 'unavailable'

    const wfScore = hasFirmsSignal ? firmsBoost : 0
    const flScore = hasGlofasSignal ? clamp(Math.round(glofasSurge * 0.85), 0, 100) : 0
    const offlineHazards: HazardAssessment[] = [
      {
        id: 'wildfire',
        label: HAZARD_LABELS.wildfire,
        score: wfScore,
        level: riskLevelFor(wfScore),
        confidence: hasFirmsSignal ? 0.35 : 0,
        driver: hasFirmsSignal
          ? `${firmsHotspotsCount} thermal hotspot${firmsHotspotsCount === 1 ? '' : 's'} · atmospheric feed offline`
          : 'Atmospheric feed offline',
        limitations: HAZARD_LIMITATIONS.wildfire,
      },
      {
        id: 'flood',
        label: HAZARD_LABELS.flood,
        score: flScore,
        level: riskLevelFor(flScore),
        confidence: hasGlofasSignal ? 0.45 : 0,
        driver: hasGlofasSignal
          ? `${flood!.riverDischargeMax3dM3s.toFixed(0)} m3/s GloFAS (${flood!.dischargeAnomalyRatio!.toFixed(1)}x med) · precipitation feed offline`
          : 'Precipitation feed offline',
        limitations: HAZARD_LIMITATIONS.flood,
      },
      {
        id: 'heatwave',
        label: HAZARD_LABELS.heatwave,
        score: 0,
        level: 'LOW',
        confidence: 0,
        driver: 'Thermal feed offline',
        limitations: HAZARD_LIMITATIONS.heatwave,
      },
      {
        id: 'landslide',
        label: HAZARD_LABELS.landslide,
        score: 0,
        level: 'LOW',
        confidence: 0,
        driver: 'Soil & rainfall feed offline',
        limitations: HAZARD_LIMITATIONS.landslide,
      },
      {
        id: 'cyclone',
        label: HAZARD_LABELS.cyclone,
        score: 0,
        level: 'LOW',
        confidence: 0,
        driver: 'Barometric feed offline',
        limitations: HAZARD_LIMITATIONS.cyclone,
      },
    ]

    const dominantHazard = pickDominantHazard(offlineHazards)
    const airPenalty = hasDirectHazardFeed && air?.usAqi !== undefined ? clamp((air.usAqi - 50) * 0.18, 0, 20) : 0
    const overallScore = hasDirectHazardFeed ? clamp(Math.round(wfScore * 0.28 + flScore * 0.27 + airPenalty), 0, 100) : 0
    const overallLevel = riskLevelFor(overallScore)
    const aqiPart = air?.usAqi !== undefined ? `US AQI ${Math.round(air.usAqi)} (${air.category}) · ` : ''
    const signalPart = hasDirectHazardFeed ? ` Dominant signal: ${dominantHazard.label} ${dominantHazard.level} (${dominantHazard.score}/100).` : ''
    return {
      overallScore,
      overallLevel,
      trustTier: 'Limited',
      dominantHazard,
      hazards: offlineHazards,
      air,
      flood,
      coverage,
      observability,
      firmsCount: firmsHotspotsCount,
      dataQuality,
      brief: `${aqiPart}${optical.length} optical & ${radar.length} radar captures indexed; weather telemetry unavailable (${dataQuality}).${signalPart}`,
    }
  }

  const missingCore = missingWeatherFields(weather)
  const hasWeatherCore = missingCore.length === 0
  const dataQuality: MonitoringReport['dataQuality'] = hasWeatherCore && hasAir ? 'complete' : 'partial'
  const trustTier = computeTrustTier({ weather, air, observability, coverage })

  const heatIndexC = weather.humidityPct !== undefined ? rothfuszHeatIndexC(weather.tempC, weather.humidityPct) : undefined
  const enrichedWeather: WeatherSnapshot = heatIndexC !== undefined ? { ...weather, heatIndexC } : { ...weather }

  const baseConf = clamp(
    0.45 +
      (hasAir ? 0.12 : 0) +
      (hasFlood ? 0.1 : 0) +
      (optical.length > 0 ? 0.12 : 0) +
      (radar.length > 0 ? 0.12 : 0) +
      (firmsHotspotsCount !== undefined ? 0.08 : 0),
    0.3,
    0.98,
  )

  const absLat = lat !== undefined ? Math.abs(lat) : 35
  const climate = climateBandFor(absLat)

  // 1. Wildfire: biome-normalized Canadian FWI-inspired thresholds + active NOAA-20/21 FIRMS detections
  let wildfireScore = 0
  let wildfireConf = 0
  let wildfireDriver = 'Humidity/wind telemetry unavailable'
  if (weather.humidityPct !== undefined && weather.windSpeedKmh !== undefined && weather.precip7dMm !== undefined) {
    const tempComponent = clamp((weather.tempC - climate.tempFloorC) * 1.45, 0, 40)
    const dryAirComponent = clamp((80 - weather.humidityPct) * 0.48, 0, 35)
    const windComponent = clamp(weather.windSpeedKmh * 0.55, 0, 30)
    const droughtComponent = clamp((28 - weather.precip7dMm) * 0.65, 0, 20)
    const soilComponent =
      weather.soilMoisture !== undefined ? clamp((0.32 - weather.soilMoisture) * 65, 0, 18) : droughtComponent * 0.7
    const rawFwi =
      tempComponent * 0.34 +
      dryAirComponent * 0.28 +
      windComponent * 0.22 +
      droughtComponent * 0.16 +
      soilComponent * 0.25
    const tempGate = clamp((weather.tempC - 2) / 10, 0, 1)
    const fwiNormalized = clamp((rawFwi / climate.fwiExtremeRef) * 100 * tempGate, 0, 100)
    wildfireScore = clamp(Math.round(fwiNormalized + firmsBoost), 0, 100)
    wildfireConf = round2(baseConf)
    wildfireDriver = [
      `${weather.tempC.toFixed(1)}°C`,
      `${Math.round(weather.humidityPct)}% RH`,
      `${Math.round(weather.windSpeedKmh)} km/h wind`,
      `${climate.band} FWI`,
      ...(firmsHotspotsCount && firmsHotspotsCount > 0
        ? [`${firmsHotspotsCount} thermal hotspot${firmsHotspotsCount === 1 ? '' : 's'}`]
        : []),
    ].join(' · ')
  } else if (firmsHotspotsCount && firmsHotspotsCount > 0) {
    wildfireScore = firmsBoost
    wildfireConf = 0.35
    wildfireDriver = `${firmsHotspotsCount} thermal hotspot${firmsHotspotsCount === 1 ? '' : 's'} · weather telemetry incomplete`
  }

  // 2. Flood: GloFAS river discharge exceedance + 7d/30d observed rain + soil moisture + low-elevation drainage
  const hasPrecip7d = weather.precip7dMm !== undefined
  const hasPrecip30d = weather.precip30dMm !== undefined
  const hasFullPrecipHist = hasPrecip7d && hasPrecip30d
  const rain7Risk = hasPrecip7d ? clamp((weather.precip7dMm! / 95) * 100, 0, 100) : 0
  const rain30Risk = hasPrecip30d ? clamp((weather.precip30dMm! / 220) * 100, 0, 100) : rain7Risk * 0.7
  const activeRainRisk = weather.precipCurrentMm !== undefined ? clamp(weather.precipCurrentMm * 14, 0, 100) : 0
  const soilWetRisk =
    weather.soilMoisture !== undefined ? clamp((weather.soilMoisture - 0.2) * 240, 0, 100) : rain7Risk * 0.7
  const lowElevBoost = weather.elevationM !== undefined ? clamp((60 - weather.elevationM) * 0.35, 0, 15) : 0

  let floodScore = 0
  let floodConf = 0
  let floodDriver = 'Precipitation & GloFAS telemetry unavailable'
  if (hasPrecip7d || glofasSurge !== undefined) {
    const localPluvial = rain30Risk * 0.32 + rain7Risk * 0.32 + soilWetRisk * 0.24 + activeRainRisk * 0.12 + lowElevBoost
    if (hasPrecip7d && glofasSurge !== undefined) {
      floodScore = clamp(
        Math.round(Math.max(localPluvial * 0.85, localPluvial * 0.55 + glofasSurge * 0.45, glofasSurge * 0.85)),
        0,
        100,
      )
      floodConf = round2(hasFullPrecipHist ? baseConf : baseConf * 0.75)
      const rainLabel = hasPrecip30d
        ? `${weather.precip7dMm!.toFixed(0)} mm (7d) · ${weather.precip30dMm!.toFixed(0)} mm (30d)`
        : `${weather.precip7dMm!.toFixed(0)} mm (7d) · 30d rain unavailable`
      floodDriver = `${rainLabel} · ${flood!.riverDischargeMax3dM3s.toFixed(0)} m3/s (${flood!.dischargeAnomalyRatio!.toFixed(1)}x med)`
    } else if (hasPrecip7d) {
      floodScore = clamp(Math.round(localPluvial), 0, 100)
      floodConf = round2(hasFullPrecipHist ? baseConf : baseConf * 0.7)
      floodDriver = hasPrecip30d
        ? `${weather.precip7dMm!.toFixed(0)} mm (7d) · ${weather.precip30dMm!.toFixed(0)} mm (30d)`
        : `${weather.precip7dMm!.toFixed(0)} mm (7d) · 30d rain unavailable`
    } else {
      floodScore = clamp(Math.round(glofasSurge! * 0.85), 0, 100)
      floodConf = round2(baseConf * 0.65)
      floodDriver = `${flood!.riverDischargeMax3dM3s.toFixed(0)} m3/s GloFAS (${flood!.dischargeAnomalyRatio!.toFixed(1)}x med) · rain history unavailable`
    }
  }

  // 3. Heat stress: Rothfusz Heat Index + apparent temperature
  let heatwaveScore = 0
  let heatwaveConf = 0
  let heatwaveDriver = `${weather.tempC.toFixed(1)}°C air · RH/apparent temp unavailable`
  if (heatIndexC !== undefined || weather.apparentTempC !== undefined) {
    const effectiveHeatC = Math.max(heatIndexC ?? weather.tempC, weather.apparentTempC ?? heatIndexC ?? weather.tempC)
    const apparentRisk = clamp((effectiveHeatC - 26) * 4.5, 0, 100)
    const ambientHeat = clamp((weather.tempC - 25) * 4.2, 0, 100)
    heatwaveScore = clamp(Math.round(apparentRisk * 0.65 + ambientHeat * 0.35), 0, 100)
    heatwaveConf = round2(heatIndexC !== undefined ? baseConf : baseConf * 0.7)
    heatwaveDriver =
      heatIndexC !== undefined
        ? `HI ${heatIndexC.toFixed(1)}°C · ${weather.tempC.toFixed(1)}°C air`
        : `Apparent ${effectiveHeatC.toFixed(1)}°C · ${weather.tempC.toFixed(1)}°C air`
  }

  // 4. Landslide / Runoff & Saturation: require rainfall + soil moisture trigger alongside relief factor
  let landslideScore = 0
  let landslideConf = 0
  let landslideDriver = 'Precipitation/soil telemetry unavailable'
  if (hasPrecip7d) {
    const rainGate = Math.max(
      clamp((weather.precip7dMm! - 10) / 25, 0, 1),
      hasPrecip30d ? clamp((weather.precip30dMm! - 45) / 80, 0, 1) : 0,
    )
    const soilGate = weather.soilMoisture !== undefined ? clamp((weather.soilMoisture - 0.18) / 0.12, 0, 1) : rainGate
    const triggerGate = Math.min(rainGate, soilGate)
    const reliefFactor = weather.elevationM !== undefined ? clamp(weather.elevationM / 1200, 0.2, 1) : 0.45
    landslideScore = clamp(
      Math.round((rain7Risk * 0.42 + soilWetRisk * 0.38 + rain30Risk * 0.2) * (0.55 + reliefFactor * 0.45) * triggerGate),
      0,
      100,
    )
    landslideConf = round2(hasFullPrecipHist ? baseConf : baseConf * 0.7)
    const rainSuffix = hasPrecip30d ? `${weather.precip7dMm!.toFixed(0)} mm / 7d` : `${weather.precip7dMm!.toFixed(0)} mm / 7d (30d partial)`
    landslideDriver =
      weather.soilMoisture !== undefined
        ? `Soil ${(weather.soilMoisture * 100).toFixed(0)}% · ${rainSuffix} · ${Math.round(weather.elevationM ?? 0)} m elev`
        : `${rainSuffix} · ${Math.round(weather.elevationM ?? 0)} m elev`
  }

  // 5. Storm & Pressure: sea-level pressure deficit + 10 m gale wind
  const mslPressureHpa = seaLevelPressureHpa(weather)
  let cycloneScore = 0
  let cycloneConf = 0
  let cycloneDriver = 'MSL barometric/wind telemetry unavailable'
  if (mslPressureHpa !== undefined && weather.windSpeedKmh !== undefined) {
    const tropicalFactor = absLat <= 28 ? 1.15 : 0.85
    const pressureDeficit = clamp((1008 - mslPressureHpa) * 2.8, 0, 100)
    const galeWind = clamp((weather.windSpeedKmh - 28) * 1.45, 0, 100)
    cycloneScore = clamp(Math.round((pressureDeficit * 0.55 + galeWind * 0.45) * tropicalFactor), 0, 100)
    cycloneConf = round2(baseConf)
    cycloneDriver = `${Math.round(mslPressureHpa)} hPa MSL · ${Math.round(weather.windSpeedKmh)} km/h wind`
  }

  const hazards: HazardAssessment[] = [
    {
      id: 'wildfire',
      label: HAZARD_LABELS.wildfire,
      score: wildfireScore,
      level: riskLevelFor(wildfireScore),
      confidence: wildfireConf,
      driver: wildfireDriver,
      limitations: HAZARD_LIMITATIONS.wildfire,
    },
    {
      id: 'flood',
      label: HAZARD_LABELS.flood,
      score: floodScore,
      level: riskLevelFor(floodScore),
      confidence: floodConf,
      driver: floodDriver,
      limitations: HAZARD_LIMITATIONS.flood,
    },
    {
      id: 'heatwave',
      label: HAZARD_LABELS.heatwave,
      score: heatwaveScore,
      level: riskLevelFor(heatwaveScore),
      confidence: heatwaveConf,
      driver: heatwaveDriver,
      limitations: HAZARD_LIMITATIONS.heatwave,
    },
    {
      id: 'landslide',
      label: HAZARD_LABELS.landslide,
      score: landslideScore,
      level: riskLevelFor(landslideScore),
      confidence: landslideConf,
      driver: landslideDriver,
      limitations: HAZARD_LIMITATIONS.landslide,
    },
    {
      id: 'cyclone',
      label: HAZARD_LABELS.cyclone,
      score: cycloneScore,
      level: riskLevelFor(cycloneScore),
      confidence: cycloneConf,
      driver: cycloneDriver,
      limitations: HAZARD_LIMITATIONS.cyclone,
    },
  ]

  const dominantHazard = pickDominantHazard(hazards)
  const airPenalty = air?.usAqi !== undefined ? clamp((air.usAqi - 50) * 0.18, 0, 20) : 0
  const overallScore = clamp(
    Math.round(wildfireScore * 0.28 + floodScore * 0.27 + heatwaveScore * 0.22 + landslideScore * 0.13 + cycloneScore * 0.1 + airPenalty),
    0,
    100,
  )
  const overallLevel = riskLevelFor(overallScore)
  const aqiText = air?.usAqi !== undefined ? ` · US AQI ${Math.round(air.usAqi)} (${air.category})` : ''

  let brief: string
  if (!hasWeatherCore && hazards.every((h) => h.confidence === 0)) {
    brief = `${weather.tempC.toFixed(1)}°C${aqiText} · Incomplete atmospheric telemetry (missing ${missingCore.join(', ')}); hazard scoring suspended.`
  } else {
    const parts = [
      `${weather.tempC.toFixed(1)}°C`,
      ...(weather.humidityPct !== undefined ? [`${Math.round(weather.humidityPct)}% RH`] : []),
      ...(weather.precip30dMm !== undefined
        ? [`${weather.precip30dMm.toFixed(0)} mm / 30d`]
        : weather.precip7dMm !== undefined
          ? [`${weather.precip7dMm.toFixed(0)} mm / 7d`]
          : []),
    ]
    const missingNote = missingCore.length ? ` · Partial weather (missing ${missingCore.join(', ')})` : ''
    brief = `${parts.join(', ')}${aqiText}${missingNote}. Dominant signal: ${dominantHazard.label} ${dominantHazard.level} (${dominantHazard.score}/100).`
  }

  return {
    overallScore,
    overallLevel,
    trustTier,
    dominantHazard,
    hazards,
    weather: enrichedWeather,
    air,
    flood,
    coverage,
    observability,
    firmsCount: firmsHotspotsCount,
    dataQuality,
    brief,
  }
}
