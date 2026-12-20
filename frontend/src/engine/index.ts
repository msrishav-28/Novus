/**
 * engine: imagery archive discovery and report construction.
 */
export type { EngineReport, ReportOptions, ReportTimings } from './report'
export { PROFILES, profileBlurb, type SatBlurb } from './profiles'

import type { Place, SatInfo, SatProfile } from '@/types'
import { resolveProfile } from './profiles'
import type { EngineReport, ReportOptions } from './report'

/**
 * The report engine is loaded on demand on first search.
 */
export async function computeReport(place: Place, opts?: ReportOptions): Promise<EngineReport> {
  const m = await import('./report')
  return m.computeReport(place, opts)
}

/** Curated profile for a sensor/platform NORAD id. */
export function profileFor(norad: number): SatProfile | undefined {
  return resolveProfile(norad)
}

/** Lightweight satellite metadata resolved from curated profiles alone. */
export function getSatInfo(norad: number): SatInfo | undefined {
  const profile = resolveProfile(norad)
  if (!profile) return undefined
  return {
    norad,
    name: profile.displayName ?? `NORAD ${norad}`,
    displayName: profile.displayName ?? `NORAD ${norad}`,
    category: profile.category,
    profile,
  }
}
