/**
 * Ecological, agricultural, and watershed impact metrics computed directly from AOI radius and hazard scores
 * using published IPCC Tier-1 temperate/tropical mixed biomass constants (150 tC/ha, 44/12 CO2 stoichiometry).
 */
import { riskLevelFor } from './hazards.js'
import type { ImpactAssessment, MonitoringReport } from './types.js'

const IPCC_BIOMASS_TC_PER_HA = 150
const CO2_PER_CARBON = 44 / 12

export function assessImpact(report: MonitoringReport, radiusKm = 25): ImpactAssessment {
  const rKm = Math.max(1, Math.min(100, radiusKm))
  const aoiAreaKm2 = Math.round(Math.PI * rKm * rKm * 10) / 10
  const totalHa = aoiAreaKm2 * 100
  const wildfireScore = report.hazards.find((h) => h.id === 'wildfire')?.score ?? 0
  const heatScore = report.hazards.find((h) => h.id === 'heatwave')?.score ?? 0
  const floodScore = report.hazards.find((h) => h.id === 'flood')?.score ?? 0
  const runoffScore = report.hazards.find((h) => h.id === 'landslide')?.score ?? 0

  // Proportion of AOI exposed scales conservatively with overall hazard index (0..18%)
  const exposedFraction = Math.min(0.18, (report.overallScore / 100) * 0.14)
  const elevatedAreaHa = Math.round(totalHa * exposedFraction)
  const fireWeight = 0.05 + (wildfireScore / 100) * 0.15
  const estimatedCarbonAtRiskTc = Math.round(elevatedAreaHa * IPCC_BIOMASS_TC_PER_HA * fireWeight)
  const estimatedCo2eTonnes = Math.round(estimatedCarbonAtRiskTc * CO2_PER_CARBON)

  const dryStress = Math.round(wildfireScore * 0.55 + heatScore * 0.45)
  const runoffPressure = Math.round(floodScore * 0.55 + runoffScore * 0.45)

  return {
    radiusKm: rKm,
    aoiAreaKm2,
    elevatedAreaHa,
    estimatedCarbonAtRiskTc,
    estimatedCo2eTonnes,
    cropStressLevel: riskLevelFor(dryStress),
    waterRunoffPressure: riskLevelFor(runoffPressure),
    methodology: 'IPCC Tier 1 (150 tC/ha, 44/12 CO2e) scaled by physical hazard score',
    limitations: 'Assumes uniform IPCC Tier-1 biomass density (150 tC/ha) across the AOI without site-specific field inventory or land-cover stratification.',
  }
}
