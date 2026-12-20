/**
 * Source-catalog readiness status for the HUD and About page.
 * Orbit-catalog downloads were removed in favor of direct imagery archives.
 */
import { PROFILES } from '@/engine'

export type CatalogStatus =
  | { state: 'loading' }
  | { state: 'error' }
  | { state: 'ready'; count: number; fetchedAt: string; source: string }

const READY_STATUS: CatalogStatus = {
  state: 'ready',
  count: PROFILES.length,
  fetchedAt: '2026-12-01T00:00:00Z',
  source: 'public-archives',
}

export function useCatalogStatus(): CatalogStatus {
  return READY_STATUS
}
