/**
 * Environmental & multi-hazard monitoring types derived from live weather/AQI
 * telemetry, active thermal detections (NASA FIRMS NOAA-20/21), and satellite imagery coverage.
 */

export type RiskLevel = 'LOW' | 'MODERATE' | 'HIGH' | 'EXTREME'

export type TrustTier = 'High' | 'Moderate' | 'Limited'

export type HazardId = 'wildfire' | 'flood' | 'heatwave' | 'landslide' | 'cyclone'

export interface HazardAssessment {
  id: HazardId
  label: string
  score: number
  level: RiskLevel
  confidence: number
  driver: string
  limitations: string
}

export interface MonitoringCapture {
  collection: string
  spot?: 'clear' | 'cirrus' | 'cloud' | 'shadow' | 'unknown'
  cloudCoverPct?: number
}

export interface WeatherSnapshot {
  tempC: number
  apparentTempC?: number
  heatIndexC?: number
  humidityPct?: number
  precipCurrentMm?: number
  precip7dMm?: number
  precip30dMm?: number
  windSpeedKmh?: number
  windDirDeg?: number
  surfacePressureHpa?: number
  pressureMslHpa?: number
  soilMoisture?: number
  elevationM?: number
  observedAt?: string
  source: 'open-meteo'
}

export interface FloodSnapshot {
  riverDischargeM3s: number
  riverDischargeMax3dM3s: number
  riverDischargeMedianM3s?: number
  dischargeAnomalyRatio?: number
  observedAt?: string
  source: 'open-meteo-glofas'
}

export type AqiCategory = 'Good' | 'Moderate' | 'Unhealthy (Sensitive)' | 'Unhealthy' | 'Very Unhealthy' | 'Hazardous'

export interface AirQualitySnapshot {
  usAqi?: number
  europeanAqi?: number
  pm25?: number
  pm10?: number
  ozone?: number
  no2?: number
  dust?: number
  uvIndex?: number
  category: AqiCategory
  observedAt?: string
  source: 'open-meteo-aqi'
}

export interface FirmsHotspot {
  lat: number
  lon: number
  brightnessK: number
  frpMw: number
  confidence: 'low' | 'nominal' | 'high'
  satellite: 'NOAA-20' | 'NOAA-21'
  acqDate: string
  acqTime: string
  distanceKm: number
}

export interface ObservabilityAssessment {
  status: 'clear' | 'partial-cloud' | 'cloud-blind' | 'sar-fallback' | 'sar-only' | 'no-optical'
  cloudCoverAvgPct?: number
  opticalAbstained: boolean
  reason?: string
}

export interface ImpactAssessment {
  radiusKm: number
  aoiAreaKm2: number
  elevatedAreaHa: number
  estimatedCarbonAtRiskTc: number
  estimatedCo2eTonnes: number
  cropStressLevel: RiskLevel
  waterRunoffPressure: RiskLevel
  methodology: string
  limitations: string
}

export interface EvidenceItem {
  id: string
  source: string
  metric: string
  value: string
  observedAt?: string
}

export interface MonitoringInsight {
  summary: string
  citedIds: string[]
  source: 'deterministic' | 'gemini'
  verified: boolean
  abstainedOptical: boolean
}

export interface MonitoringReport {
  overallScore: number
  overallLevel: RiskLevel
  trustTier: TrustTier
  dominantHazard: HazardAssessment
  hazards: HazardAssessment[]
  weather?: WeatherSnapshot
  air?: AirQualitySnapshot
  flood?: FloodSnapshot
  coverage: {
    opticalScenes: number
    clearOpticalScenes: number
    radarScenes: number
    geoWatchers: number
    cloudCoverAvgPct?: number
  }
  observability: ObservabilityAssessment
  firmsCount?: number
  impact?: ImpactAssessment
  evidenceBundle?: EvidenceItem[]
  dataQuality: 'complete' | 'partial' | 'imagery-only' | 'unavailable'
  brief: string
}
