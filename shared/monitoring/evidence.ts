/**
 * Citation-locked Evidence Bundle, deterministic brief builder, strict CITECHECK-style citation
 * verifier (reconciling [Ex] IDs, numeric claims, and optical abstention), and runtime sanitizer.
 */
import { assessObservability, computeTrustTier, HAZARD_LABELS, HAZARD_LIMITATIONS, pickDominantHazard, riskLevelFor, seaLevelPressureHpa } from './hazards.js'
import type {
  AirQualitySnapshot,
  AqiCategory,
  EvidenceItem,
  FirmsHotspot,
  FloodSnapshot,
  HazardAssessment,
  HazardId,
  ImpactAssessment,
  MonitoringInsight,
  MonitoringReport,
  ObservabilityAssessment,
  RiskLevel,
  TrustTier,
  WeatherSnapshot,
} from './types.js'

const RISK_LEVELS = new Set<RiskLevel>(['LOW', 'MODERATE', 'HIGH', 'EXTREME'])
const TRUST_TIERS = new Set<TrustTier>(['High', 'Moderate', 'Limited'])
const HAZARD_IDS = new Set<HazardId>(['wildfire', 'flood', 'heatwave', 'landslide', 'cyclone'])
const OBS_STATUSES = new Set<ObservabilityAssessment['status']>([
  'clear',
  'partial-cloud',
  'cloud-blind',
  'sar-fallback',
  'sar-only',
  'no-optical',
])
const DATA_QUALITIES = new Set<MonitoringReport['dataQuality']>(['complete', 'partial', 'imagery-only', 'unavailable'])
const AQI_CATEGORIES = new Set<AqiCategory>([
  'Good',
  'Moderate',
  'Unhealthy (Sensitive)',
  'Unhealthy',
  'Very Unhealthy',
  'Hazardous',
])

const isFiniteIn = (v: unknown, lo: number, hi: number): v is number =>
  typeof v === 'number' && Number.isFinite(v) && v >= lo && v <= hi

const isPlainObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v)

/** Strips control chars, newlines, and forged [Ex] citation tags to prevent prompt injection. */
function sanitizeText(v: unknown, maxLen: number): string | null {
  if (typeof v !== 'string') return null
  const cleaned = v
    .replace(/[\u0000-\u001f\u007f]/g, ' ')
    .replace(/\[E\d+\]/gi, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen)
  return cleaned
}

function validateHazard(raw: unknown): HazardAssessment | null {
  if (!isPlainObject(raw)) return null
  const id = raw.id
  if (typeof id !== 'string' || !HAZARD_IDS.has(id as HazardId)) return null
  const hazardId = id as HazardId
  const rawLabel = sanitizeText(raw.label, 48)
  const driver = sanitizeText(raw.driver, 180)
  if (!rawLabel || driver === null) return null
  if (!isFiniteIn(raw.score, 0, 100)) return null
  if (typeof raw.level !== 'string' || !RISK_LEVELS.has(raw.level as RiskLevel)) return null
  if (!isFiniteIn(raw.confidence, 0, 1)) return null
  if (raw.limitations !== undefined && sanitizeText(raw.limitations, 220) === null) return null
  const score = Math.round(raw.score)
  return {
    id: hazardId,
    label: HAZARD_LABELS[hazardId],
    score,
    level: riskLevelFor(score),
    confidence: Math.round(raw.confidence * 100) / 100,
    driver,
    limitations: HAZARD_LIMITATIONS[hazardId],
  }
}

function validateWeather(raw: unknown): WeatherSnapshot | null {
  if (!isPlainObject(raw)) return null
  if (raw.source !== 'open-meteo') return null
  if (!isFiniteIn(raw.tempC, -100, 70)) return null
  let observedAt: string | undefined
  if (raw.observedAt !== undefined) {
    const cleanObs = sanitizeText(raw.observedAt, 48)
    if (cleanObs === null) return null
    if (cleanObs) observedAt = cleanObs
  }

  const out: WeatherSnapshot = {
    tempC: raw.tempC,
    ...(observedAt !== undefined ? { observedAt } : {}),
    source: 'open-meteo',
  }
  const optFields: Array<[keyof WeatherSnapshot, number, number]> = [
    ['apparentTempC', -120, 85],
    ['heatIndexC', -120, 95],
    ['humidityPct', 0, 100],
    ['precipCurrentMm', 0, 5000],
    ['precip7dMm', 0, 10000],
    ['precip30dMm', 0, 15000],
    ['windSpeedKmh', 0, 500],
    ['windDirDeg', 0, 360],
    ['surfacePressureHpa', 300, 1100],
    ['pressureMslHpa', 800, 1100],
    ['soilMoisture', 0, 1],
    ['elevationM', -500, 9000],
  ]
  for (const [key, lo, hi] of optFields) {
    const val = raw[key]
    if (val !== undefined) {
      if (!isFiniteIn(val, lo, hi)) return null
      ;(out as unknown as Record<string, unknown>)[key] = val
    }
  }
  return out
}

function validateAir(raw: unknown): AirQualitySnapshot | null {
  if (!isPlainObject(raw)) return null
  if (raw.source !== 'open-meteo-aqi') return null
  if (typeof raw.category !== 'string' || !AQI_CATEGORIES.has(raw.category as AqiCategory)) return null
  let observedAt: string | undefined
  if (raw.observedAt !== undefined) {
    const cleanObs = sanitizeText(raw.observedAt, 48)
    if (cleanObs === null) return null
    if (cleanObs) observedAt = cleanObs
  }

  const out: AirQualitySnapshot = {
    category: raw.category as AqiCategory,
    ...(observedAt !== undefined ? { observedAt } : {}),
    source: 'open-meteo-aqi',
  }
  const optFields: Array<[keyof AirQualitySnapshot, number, number]> = [
    ['usAqi', 0, 1000],
    ['europeanAqi', 0, 1000],
    ['pm25', 0, 50000],
    ['pm10', 0, 50000],
    ['ozone', 0, 50000],
    ['no2', 0, 50000],
    ['dust', 0, 50000],
    ['uvIndex', 0, 30],
  ]
  for (const [key, lo, hi] of optFields) {
    const val = raw[key]
    if (val !== undefined) {
      if (!isFiniteIn(val, lo, hi)) return null
      ;(out as unknown as Record<string, unknown>)[key] = val
    }
  }
  return out
}

function validateFlood(raw: unknown): FloodSnapshot | null {
  if (!isPlainObject(raw)) return null
  if (raw.source !== 'open-meteo-glofas') return null
  if (!isFiniteIn(raw.riverDischargeM3s, 0, 1_000_000)) return null
  if (!isFiniteIn(raw.riverDischargeMax3dM3s, 0, 1_000_000)) return null
  let observedAt: string | undefined
  if (raw.observedAt !== undefined) {
    const cleanObs = sanitizeText(raw.observedAt, 48)
    if (cleanObs === null) return null
    if (cleanObs) observedAt = cleanObs
  }

  const out: FloodSnapshot = {
    riverDischargeM3s: raw.riverDischargeM3s,
    riverDischargeMax3dM3s: raw.riverDischargeMax3dM3s,
    ...(observedAt !== undefined ? { observedAt } : {}),
    source: 'open-meteo-glofas',
  }
  if (raw.riverDischargeMedianM3s !== undefined) {
    if (!isFiniteIn(raw.riverDischargeMedianM3s, 0, 1_000_000)) return null
    out.riverDischargeMedianM3s = raw.riverDischargeMedianM3s
  }
  if (raw.dischargeAnomalyRatio !== undefined) {
    if (!isFiniteIn(raw.dischargeAnomalyRatio, 0, 10000)) return null
    out.dischargeAnomalyRatio = raw.dischargeAnomalyRatio
  }
  return out
}

function validateImpact(raw: unknown): ImpactAssessment | null {
  if (!isPlainObject(raw)) return null
  if (!isFiniteIn(raw.radiusKm, 1, 100)) return null
  if (!isFiniteIn(raw.aoiAreaKm2, 0, 100000)) return null
  if (!isFiniteIn(raw.elevatedAreaHa, 0, 10_000_000)) return null
  if (!isFiniteIn(raw.estimatedCarbonAtRiskTc, 0, 1e12)) return null
  if (!isFiniteIn(raw.estimatedCo2eTonnes, 0, 1e12)) return null
  if (typeof raw.cropStressLevel !== 'string' || !RISK_LEVELS.has(raw.cropStressLevel as RiskLevel)) return null
  if (typeof raw.waterRunoffPressure !== 'string' || !RISK_LEVELS.has(raw.waterRunoffPressure as RiskLevel)) return null
  const methodology = sanitizeText(raw.methodology, 200)
  if (!methodology) return null
  if (raw.limitations !== undefined && sanitizeText(raw.limitations, 240) === null) return null
  return {
    radiusKm: raw.radiusKm,
    aoiAreaKm2: raw.aoiAreaKm2,
    elevatedAreaHa: raw.elevatedAreaHa,
    estimatedCarbonAtRiskTc: raw.estimatedCarbonAtRiskTc,
    estimatedCo2eTonnes: raw.estimatedCo2eTonnes,
    cropStressLevel: raw.cropStressLevel as RiskLevel,
    waterRunoffPressure: raw.waterRunoffPressure as RiskLevel,
    methodology,
    limitations:
      'Assumes uniform IPCC Tier-1 biomass density (150 tC/ha) across the AOI without site-specific field inventory or land-cover stratification.',
  }
}

/**
 * Strict runtime sanitizer and schema validator for untrusted MonitoringReport JSON payloads.
 * Always drops client-supplied `evidenceBundle` so server endpoints rebuild [E1..E7] from validated numbers.
 */
export function validateMonitoringReport(raw: unknown): MonitoringReport | null {
  if (!isPlainObject(raw)) return null
  if (!isFiniteIn(raw.overallScore, 0, 100)) return null
  if (typeof raw.overallLevel !== 'string' || !RISK_LEVELS.has(raw.overallLevel as RiskLevel)) return null
  if (typeof raw.dataQuality !== 'string' || !DATA_QUALITIES.has(raw.dataQuality as MonitoringReport['dataQuality'])) return null

  if (!validateHazard(raw.dominantHazard)) return null
  if (!Array.isArray(raw.hazards) || raw.hazards.length === 0 || raw.hazards.length > 10) return null
  const hazards: HazardAssessment[] = []
  for (const item of raw.hazards) {
    const h = validateHazard(item)
    if (!h) return null
    hazards.push(h)
  }
  const dominantHazard = pickDominantHazard(hazards)

  if (!isPlainObject(raw.coverage)) return null
  const cov = raw.coverage
  if (
    !isFiniteIn(cov.opticalScenes, 0, 10000) ||
    !isFiniteIn(cov.clearOpticalScenes, 0, 10000) ||
    !isFiniteIn(cov.radarScenes, 0, 10000) ||
    !isFiniteIn(cov.geoWatchers, 0, 100)
  ) {
    return null
  }
  let covCloud: number | undefined
  if (cov.cloudCoverAvgPct !== undefined) {
    if (!isFiniteIn(cov.cloudCoverAvgPct, 0, 100)) return null
    covCloud = cov.cloudCoverAvgPct
  }

  if (!isPlainObject(raw.observability)) return null
  const obs = raw.observability
  if (typeof obs.status !== 'string' || !OBS_STATUSES.has(obs.status as ObservabilityAssessment['status'])) return null
  if (typeof obs.opticalAbstained !== 'boolean') return null
  if (obs.cloudCoverAvgPct !== undefined && !isFiniteIn(obs.cloudCoverAvgPct, 0, 100)) return null
  if (obs.reason !== undefined && sanitizeText(obs.reason, 240) === null) return null

  let weather: WeatherSnapshot | undefined
  if (raw.weather !== undefined) {
    const w = validateWeather(raw.weather)
    if (!w) return null
    weather = w
  }

  let air: AirQualitySnapshot | undefined
  if (raw.air !== undefined) {
    const a = validateAir(raw.air)
    if (!a) return null
    air = a
  }

  let flood: FloodSnapshot | undefined
  if (raw.flood !== undefined) {
    const f = validateFlood(raw.flood)
    if (!f) return null
    flood = f
  }

  let firmsCount: number | undefined
  if (raw.firmsCount !== undefined) {
    if (!isFiniteIn(raw.firmsCount, 0, 1_000_000)) return null
    firmsCount = Math.round(raw.firmsCount)
  }

  let impact: ImpactAssessment | undefined
  if (raw.impact !== undefined) {
    const imp = validateImpact(raw.impact)
    if (!imp) return null
    impact = imp
  }

  const brief = sanitizeText(raw.brief, 360)
  if (brief === null) return null

  const coverage = {
    opticalScenes: Math.round(cov.opticalScenes),
    clearOpticalScenes: Math.min(Math.round(cov.clearOpticalScenes), Math.round(cov.opticalScenes)),
    radarScenes: Math.round(cov.radarScenes),
    geoWatchers: Math.round(cov.geoWatchers),
    ...(covCloud !== undefined ? { cloudCoverAvgPct: covCloud } : {}),
  }
  const observability = assessObservability(
    coverage.opticalScenes,
    coverage.clearOpticalScenes,
    coverage.radarScenes,
    coverage.cloudCoverAvgPct,
  )
  if (raw.trustTier !== undefined && (typeof raw.trustTier !== 'string' || !TRUST_TIERS.has(raw.trustTier as TrustTier))) {
    return null
  }
  const overallScore = Math.round(raw.overallScore)
  const overallLevel = riskLevelFor(overallScore)
  const trustTier = computeTrustTier({ weather, air, observability, coverage })

  return {
    overallScore,
    overallLevel,
    trustTier,
    dominantHazard,
    hazards,
    weather,
    air,
    flood,
    coverage,
    observability,
    ...(firmsCount !== undefined ? { firmsCount } : {}),
    ...(impact !== undefined ? { impact } : {}),
    dataQuality: raw.dataQuality as MonitoringReport['dataQuality'],
    brief,
  }
}

export function buildEvidenceBundle(
  report: MonitoringReport,
  placeLabel: string,
  lat: number,
  lon: number,
  hotspots: readonly FirmsHotspot[] = [],
): EvidenceItem[] {
  const safePlace = sanitizeText(placeLabel, 80) || `${lat.toFixed(2)}, ${lon.toFixed(2)}`
  const allSuspended = report.hazards.every((h) => h.confidence === 0)
  const items: EvidenceItem[] = [
    {
      id: 'E1',
      source: 'AOI Coordinates & Risk Score',
      metric: 'Overall hazard composite',
      value: allSuspended
        ? `hazard scoring suspended (${report.dataQuality}) · trust: ${report.trustTier} at ${safePlace} (${lat.toFixed(2)}, ${lon.toFixed(2)})`
        : `${report.overallScore}/100 (${report.overallLevel}) · trust: ${report.trustTier} · dominant: ${report.dominantHazard.label} ${report.dominantHazard.score}/100 at ${safePlace} (${lat.toFixed(2)}, ${lon.toFixed(2)})`,
      observedAt: report.weather?.observedAt,
    },
  ]

  if (report.weather) {
    const w = report.weather
    const mslHpa = seaLevelPressureHpa(w)
    const pressureText =
      mslHpa !== undefined
        ? `${Math.round(mslHpa)} hPa MSL`
        : w.surfacePressureHpa !== undefined
          ? `${Math.round(w.surfacePressureHpa)} hPa surface (MSL uncalibrated)`
          : 'pressure unavailable'
    const precipText =
      w.precip7dMm !== undefined && w.precip30dMm !== undefined
        ? `${w.precip7dMm.toFixed(0)} mm (7d) / ${w.precip30dMm.toFixed(0)} mm (30d)`
        : w.precip7dMm !== undefined
          ? `${w.precip7dMm.toFixed(0)} mm (7d) / 30d unavailable`
          : 'precip history unavailable'
    const parts = [
      `${w.tempC.toFixed(1)}°C air`,
      ...(w.heatIndexC !== undefined ? [`Heat Index ${w.heatIndexC.toFixed(1)}°C`] : []),
      ...(w.humidityPct !== undefined ? [`${Math.round(w.humidityPct)}% RH`] : ['RH unavailable']),
      ...(w.windSpeedKmh !== undefined ? [`${Math.round(w.windSpeedKmh)} km/h wind`] : ['wind unavailable']),
      pressureText,
      precipText,
      ...(w.soilMoisture !== undefined ? [`soil ${Math.round(w.soilMoisture * 100)}%`] : []),
    ]
    items.push({
      id: 'E2',
      source: 'Open-Meteo Surface Telemetry',
      metric: 'Atmosphere & Soil',
      value: parts.join(', '),
      observedAt: w.observedAt,
    })
  }

  if (report.air?.usAqi !== undefined) {
    items.push({
      id: 'E3',
      source: 'Open-Meteo Air Quality',
      metric: 'Air Quality',
      value: `US AQI ${Math.round(report.air.usAqi)} (${report.air.category})${report.air.pm25 !== undefined ? `, PM2.5 ${report.air.pm25.toFixed(1)} ug/m3` : ''}`,
      observedAt: report.air.observedAt,
    })
  }

  const obsThresholdNote =
    report.observability.status === 'cloud-blind' || report.observability.status === 'sar-fallback'
      ? ' (>40% limit or 0 clear frames, optical abstained)'
      : report.observability.opticalAbstained
        ? ' (optical abstained)'
        : ''
  items.push({
    id: 'E4',
    source: 'Satellite Pass Coverage',
    metric: 'Optical & SAR Inventory',
    value: `${report.coverage.opticalScenes} optical (${report.coverage.clearOpticalScenes} clear), ${report.coverage.radarScenes} Sentinel-1 SAR radar, cloud status: ${report.observability.status}${report.coverage.cloudCoverAvgPct !== undefined ? ` (${report.coverage.cloudCoverAvgPct}% mean cloud)` : ''}${obsThresholdNote}`,
  })

  if (report.firmsCount !== undefined || hotspots.length > 0) {
    const n = report.firmsCount ?? hotspots.length
    items.push({
      id: 'E5',
      source: 'NASA FIRMS VIIRS NOAA-20/21',
      metric: 'Active Thermal Hotspots',
      value: `${n} active VIIRS NOAA-20/21 375 m detection${n === 1 ? '' : 's'} within AOI${hotspots.length > 0 && n > hotspots.length ? ` (${hotspots.length} strongest shown)` : ''}`,
      observedAt: hotspots[0]?.acqDate,
    })
  }

  if (report.impact) {
    items.push({
      id: 'E6',
      source: 'IPCC Tier-1 Impact Model',
      metric: 'AOI Exposure Estimate',
      value: `${report.impact.aoiAreaKm2} km2 (${report.impact.radiusKm} km radius), ${report.impact.elevatedAreaHa} ha elevated risk footprint, ${report.impact.estimatedCo2eTonnes} tCO2e biomass at risk, crop stress ${report.impact.cropStressLevel}, runoff ${report.impact.waterRunoffPressure}`,
    })
  }

  if (report.flood) {
    const f = report.flood
    const floodParts = [
      `current ${f.riverDischargeM3s.toFixed(1)} m3/s`,
      `3-day peak ${f.riverDischargeMax3dM3s.toFixed(1)} m3/s`,
      ...(f.riverDischargeMedianM3s !== undefined ? [`median ${f.riverDischargeMedianM3s.toFixed(1)} m3/s`] : []),
      ...(f.dischargeAnomalyRatio !== undefined ? [`${f.dischargeAnomalyRatio.toFixed(2)}x median`] : []),
    ]
    items.push({
      id: 'E7',
      source: 'Open-Meteo Copernicus GloFAS',
      metric: 'River Discharge',
      value: floodParts.join(', '),
      observedAt: f.observedAt,
    })
  }

  return items
}

/** Build a purely deterministic, citation-verified environmental brief with zero external API keys. */
export function buildDeterministicInsight(
  placeLabel: string,
  report: MonitoringReport,
  bundle: readonly EvidenceItem[],
): MonitoringInsight {
  const safePlace = sanitizeText(placeLabel, 80) || 'AOI'
  const e2Item = bundle.find((e) => e.id === 'E2')
  const hasE3 = bundle.some((e) => e.id === 'E3')
  const e5Item = bundle.find((e) => e.id === 'E5')
  const hasE6 = bundle.some((e) => e.id === 'E6')
  const hasE7 = bundle.some((e) => e.id === 'E7')
  const abstainedOptical = report.observability.opticalAbstained

  const allSuspended = report.hazards.every((h) => h.confidence === 0)
  const parts: string[] = [
    allSuspended
      ? `Hazard scoring for ${safePlace} is suspended because atmospheric and hydrologic inputs are insufficient to score hazards (${report.dataQuality}, ${report.trustTier} trust) [E1].`
      : `${safePlace} posts an overall hazard index of ${report.overallScore}/100 (${report.overallLevel}, ${report.trustTier} trust), led by ${report.dominantHazard.label} (${report.dominantHazard.score}/100) [E1].`,
  ]
  if (e2Item && report.weather) {
    const w = report.weather
    const segments = [
      `Surface air is ${w.tempC.toFixed(1)}°C${w.heatIndexC !== undefined ? ` (Heat Index ${w.heatIndexC.toFixed(1)}°C)` : ''}`,
      ...(w.humidityPct !== undefined ? [`${Math.round(w.humidityPct)}% RH`] : []),
      ...(w.windSpeedKmh !== undefined ? [`${Math.round(w.windSpeedKmh)} km/h wind`] : []),
      ...(w.precip7dMm !== undefined && w.precip30dMm !== undefined
        ? [`${w.precip30dMm.toFixed(0)} mm 30-day rainfall`]
        : w.precip7dMm !== undefined
          ? [`${w.precip7dMm.toFixed(0)} mm 7-day rainfall`]
          : []),
    ]
    parts.push(`${segments.join(', ')} [E2].`)
  } else if (!allSuspended) {
    parts.push('Surface atmospheric weather telemetry is unavailable [E1].')
  }
  if (hasE3 && report.air?.usAqi !== undefined) {
    parts.push(`Air quality reads US AQI ${Math.round(report.air.usAqi)} (${report.air.category}) [E3].`)
  }
  if (abstainedOptical && report.observability.reason) {
    parts.push(`${report.observability.reason.replace(/\.+$/, '')} [E4].`)
  } else {
    parts.push(
      `Imagery inventory covers ${report.coverage.opticalScenes} optical (${report.coverage.clearOpticalScenes} clear) and ${report.coverage.radarScenes} Sentinel-1 radar scenes [E4].`,
    )
  }
  if (e5Item) {
    const firmsCount = report.firmsCount ?? extractNumericTokens(e5Item.value)[0] ?? 0
    parts.push(`NASA FIRMS VIIRS NOAA-20/21 logs ${firmsCount} active thermal detections [E5].`)
  }
  if (hasE6 && report.impact) {
    parts.push(
      `Crop stress is ${report.impact.cropStressLevel} and runoff pressure is ${report.impact.waterRunoffPressure} across the ${report.impact.aoiAreaKm2} km2 AOI [E6].`,
    )
  }
  if (hasE7 && report.flood) {
    const ratioNote =
      report.flood.dischargeAnomalyRatio !== undefined
        ? ` (${report.flood.dischargeAnomalyRatio.toFixed(2)}x seasonal median)`
        : ''
    parts.push(
      `Copernicus GloFAS river discharge forecasts a 3-day peak of ${report.flood.riverDischargeMax3dM3s.toFixed(1)} m3/s${ratioNote} [E7].`,
    )
  }

  const citedIds = extractCitationIds(parts.join(' '))
  return {
    summary: parts.join(' '),
    citedIds,
    source: 'deterministic',
    verified: true,
    abstainedOptical,
  }
}

export function extractCitationIds(text: string): string[] {
  const seen = new Set<string>()
  for (const m of text.matchAll(/\[(E\d+)\]/g)) seen.add(m[1])
  return [...seen]
}

const UNIT_EXPONENT_RE = /\b(tCO2e|CO2e|km2|m3|NO2|O3)\b/g
const NUMERIC_TOKEN_RE = /(?:(?<=^|[\s(,[/:;=])-|(?<![A-Za-z0-9.]))\d+(?:\.\d+)?/g
const ISO_DATE_RE = /\b\d{4}-\d{2}-\d{2}\b/g
const OPTICAL_CLAIM_RE =
  /\b(clear optical|cloud-?free (?:view|optical|imagery|scene|pass)|cloudless (?:view|optical|imagery|scene)|unobstructed optical|visible[- ]band surface)\b/gi
const OPTICAL_NEGATION_RE = /\b(?:no|zero|0|without|not|abstain(?:ed|ing)?|unavailable|lack(?:s|ing)?)\s*$/i

function extractNumericTokens(text: string): number[] {
  const normalized = text.replace(UNIT_EXPONENT_RE, ' ')
  const nums: number[] = []
  for (const m of normalized.matchAll(NUMERIC_TOKEN_RE)) {
    const n = Number(m[0])
    if (Number.isFinite(n)) nums.push(n)
  }
  return nums
}

function numbersReconcile(claim: number, ev: number): boolean {
  if (Math.abs(claim - ev) <= 0.11) return true
  if (Number.isInteger(claim) && Math.round(ev) === claim) return true
  return false
}

function hasUnnegatedOpticalClaim(text: string): boolean {
  for (const m of text.matchAll(OPTICAL_CLAIM_RE)) {
    const idx = m.index ?? 0
    const prefix = text.slice(Math.max(0, idx - 28), idx)
    if (!OPTICAL_NEGATION_RE.test(prefix)) return true
  }
  return false
}

/**
 * Verifies an LLM-generated insight:
 * 1. Must cite at least one valid [Ex] tag and every cited [Ex] ID must exist in `bundle`.
 * 2. Every numeric claim paired in a clause with [Ex] must reconcile against numeric tokens inside
 *    the cited EvidenceItem(s), and no sentence may make un-cited numeric claims.
 * 3. When `opticalAbstained === true`, forbids non-negated claims of clear/cloud-free optical surface views.
 */
export function verifyCitations(text: string, bundle: readonly EvidenceItem[], opticalAbstained: boolean): boolean {
  const trimmed = text.trim()
  if (!trimmed || trimmed.length > 900) return false
  const cited = extractCitationIds(trimmed)
  if (!cited.length) return false

  const byId = new Map<string, EvidenceItem>()
  for (const item of bundle) byId.set(item.id, item)
  for (const id of cited) {
    if (!byId.has(id)) return false
  }

  if (opticalAbstained && hasUnnegatedOpticalClaim(trimmed)) return false

  const evNumsById = new Map<string, number[]>()
  for (const [id, item] of byId) {
    evNumsById.set(id, extractNumericTokens(item.value))
  }

  const sentences = trimmed
    .split(/(?:[.!?](?!\d)(?:\s+|$))|\n+/)
    .map((c) => c.trim())
    .filter(Boolean)

  const clauses: string[] = []
  for (const sentence of sentences) {
    const semiParts = sentence
      .split(/\s*;\s*/)
      .map((p) => p.trim())
      .filter(Boolean)
    clauses.push(...semiParts)
  }

  for (const clause of clauses) {
    const clauseIds = extractCitationIds(clause)
    if (clauseIds.length === 0) return false
    const plainClause = clause.replace(/\[E\d+\]/g, ' ')

    // Verify ISO dates against cited items' observedAt/value before stripping them from number matching
    const isoDates = [...plainClause.matchAll(ISO_DATE_RE)].map((m) => m[0])
    if (isoDates.length > 0) {
      for (const dateStr of isoDates) {
        const matchedDate = clauseIds.some((id) => {
          const item = byId.get(id)!
          return item.value.includes(dateStr) || (item.observedAt?.startsWith(dateStr) ?? false)
        })
        if (!matchedDate) return false
      }
    }

    const nums = extractNumericTokens(plainClause.replace(ISO_DATE_RE, ' '))
    if (nums.length === 0) continue

    const allowedNums = clauseIds.flatMap((id) => evNumsById.get(id) ?? [])
    for (const claimNum of nums) {
      if (!allowedNums.some((evNum) => numbersReconcile(claimNum, evNum))) return false
    }
  }

  return true
}
