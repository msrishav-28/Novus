import { fetchJson } from '@/imagery/net'

export type PlanetaryKind =
  | 'earthquake'
  | 'wildfire'
  | 'volcano'
  | 'severeStorm'
  | 'flood'
  | 'landslide'
  | 'drought'
  | 'seaLakeIce'
  | 'dustHaze'
  | 'extremeHeat'
  | 'extremeCold'
  | 'globalWarming'
  | 'ozone'

export type PlanetaryNoticeReason = 'new' | 'escalating' | 'worsening'

export interface PlanetaryHazard {
  id: string
  kind: PlanetaryKind | (string & {})
  code: string
  lat: number
  lng: number
  title: string
  severity: 1 | 2 | 3 | 4 | 5
  magnitude?: number
  magnitudeUnit?: string
  source: string
  observedAt: number
  url?: string
  distanceKm?: number
  noticeReason?: PlanetaryNoticeReason
}

export interface PlanetaryResponse {
  hazards: PlanetaryHazard[]
  nearby: PlanetaryHazard[]
  sourceOk: Record<string, boolean>
  generatedAt: number | string
}

interface PreviousHazard {
  id: string
  severity: PlanetaryHazard['severity']
  magnitude?: number
}

const PREVIOUS_SNAPSHOT_KEY = 'novus.planetary.prev'
const MAX_NOTICES = 12
const MIN_NEW_SEVERITY = 2

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function isSeverity(value: unknown): value is PlanetaryHazard['severity'] {
  return value === 1 || value === 2 || value === 3 || value === 4 || value === 5
}

function isNoticeReason(value: unknown): value is PlanetaryNoticeReason {
  return value === 'new' || value === 'escalating' || value === 'worsening'
}

function parseHazard(value: unknown): PlanetaryHazard | null {
  if (!isRecord(value)) return null
  const { id, kind, code, lat, lng, title, severity, source, observedAt } = value
  if (
    typeof id !== 'string' ||
    typeof kind !== 'string' ||
    typeof code !== 'string' ||
    typeof lat !== 'number' ||
    !Number.isFinite(lat) ||
    lat < -90 ||
    lat > 90 ||
    typeof lng !== 'number' ||
    !Number.isFinite(lng) ||
    lng < -180 ||
    lng > 180 ||
    typeof title !== 'string' ||
    !isSeverity(severity) ||
    typeof source !== 'string' ||
    typeof observedAt !== 'number' ||
    !Number.isFinite(observedAt)
  ) {
    return null
  }

  const magnitude = typeof value.magnitude === 'number' && Number.isFinite(value.magnitude) ? value.magnitude : undefined
  const distanceKm = typeof value.distanceKm === 'number' && Number.isFinite(value.distanceKm) ? value.distanceKm : undefined
  return {
    id,
    kind: kind as PlanetaryKind | (string & {}),
    code,
    lat,
    lng,
    title,
    severity,
    ...(magnitude !== undefined ? { magnitude } : {}),
    ...(typeof value.magnitudeUnit === 'string' ? { magnitudeUnit: value.magnitudeUnit } : {}),
    source,
    observedAt,
    ...(typeof value.url === 'string' ? { url: value.url } : {}),
    ...(distanceKm !== undefined ? { distanceKm } : {}),
    ...(isNoticeReason(value.noticeReason) ? { noticeReason: value.noticeReason } : {}),
  }
}

function parseSnapshot(value: string | null): Map<string, PreviousHazard> | null {
  if (!value) return null
  try {
    const parsed: unknown = JSON.parse(value)
    if (!Array.isArray(parsed)) return null
    const previous = new Map<string, PreviousHazard>()
    for (const item of parsed) {
      if (!isRecord(item) || typeof item.id !== 'string' || !isSeverity(item.severity)) return null
      previous.set(item.id, {
        id: item.id,
        severity: item.severity,
        ...(typeof item.magnitude === 'number' && Number.isFinite(item.magnitude) ? { magnitude: item.magnitude } : {}),
      })
    }
    return previous
  } catch {
    return null
  }
}

function readPreviousSnapshot(): Map<string, PreviousHazard> | null {
  try {
    return typeof window === 'undefined' ? null : parseSnapshot(window.sessionStorage.getItem(PREVIOUS_SNAPSHOT_KEY))
  } catch {
    return null
  }
}

function writeSnapshot(hazards: PlanetaryHazard[]): void {
  try {
    if (typeof window === 'undefined') return
    const snapshot: PreviousHazard[] = hazards.map(({ id, severity, magnitude }) => ({
      id,
      severity,
      ...(magnitude !== undefined ? { magnitude } : {}),
    }))
    window.sessionStorage.setItem(PREVIOUS_SNAPSHOT_KEY, JSON.stringify(snapshot))
  } catch {
    // Storage can be unavailable in private or restricted browsing contexts.
  }
}

function noticeFor(hazard: PlanetaryHazard, previous: Map<string, PreviousHazard> | null): PlanetaryNoticeReason | undefined {
  if (!previous) return undefined
  const before = previous.get(hazard.id)
  if (!before) return hazard.severity >= MIN_NEW_SEVERITY ? 'new' : undefined
  if (hazard.severity > before.severity) return 'escalating'
  if (
    typeof hazard.magnitude === 'number' &&
    typeof before.magnitude === 'number' &&
    Math.abs(hazard.magnitude) > Math.abs(before.magnitude) * 1.1
  ) {
    return 'worsening'
  }
  return undefined
}

function addNotices(
  hazards: PlanetaryHazard[],
  nearby: PlanetaryHazard[],
  previous: Map<string, PreviousHazard> | null,
): { hazards: PlanetaryHazard[]; nearby: PlanetaryHazard[] } {
  const unique = new Map<string, PlanetaryHazard>()
  for (const hazard of [...hazards, ...nearby]) {
    if (!unique.has(hazard.id)) unique.set(hazard.id, hazard)
  }

  const rankedNotices = [...unique.values()]
    .map((hazard) => ({ hazard, reason: noticeFor(hazard, previous) }))
    .filter((entry): entry is { hazard: PlanetaryHazard; reason: PlanetaryNoticeReason } => entry.reason !== undefined)
    .sort((a, b) => b.hazard.severity - a.hazard.severity || b.hazard.observedAt - a.hazard.observedAt)
    .slice(0, MAX_NOTICES)
  const noticeReasons = new Map(rankedNotices.map(({ hazard, reason }) => [hazard.id, reason]))

  const tag = (hazard: PlanetaryHazard): PlanetaryHazard => {
    const { noticeReason: _previousReason, ...untagged } = hazard
    const noticeReason = noticeReasons.get(hazard.id)
    return noticeReason ? { ...untagged, noticeReason } : untagged
  }

  return { hazards: hazards.map(tag), nearby: nearby.map(tag) }
}

function parseResponse(value: unknown): Omit<PlanetaryResponse, 'hazards' | 'nearby'> & { hazards: PlanetaryHazard[]; nearby: PlanetaryHazard[] } | null {
  if (!isRecord(value) || !Array.isArray(value.hazards) || !Array.isArray(value.nearby) || !isRecord(value.sourceOk)) return null
  if (typeof value.generatedAt !== 'number' && typeof value.generatedAt !== 'string') return null

  const sourceOk: Record<string, boolean> = {}
  for (const [source, ok] of Object.entries(value.sourceOk)) {
    if (typeof ok !== 'boolean') return null
    sourceOk[source] = ok
  }

  const hazards = value.hazards.map(parseHazard).filter((hazard): hazard is PlanetaryHazard => hazard !== null)
  const nearby = value.nearby.map(parseHazard).filter((hazard): hazard is PlanetaryHazard => hazard !== null)
  return { hazards, nearby, sourceOk, generatedAt: value.generatedAt }
}

export async function fetchPlanetaryHazards(
  lat?: number,
  lon?: number,
  radiusKm?: number,
  signal?: AbortSignal,
): Promise<PlanetaryResponse | null> {
  const query = new URLSearchParams()
  if (lat !== undefined) query.set('lat', lat.toFixed(4))
  if (lon !== undefined) query.set('lon', lon.toFixed(4))
  if (radiusKm !== undefined) query.set('radius_km', String(radiusKm))
  const suffix = query.size ? `?${query.toString()}` : ''

  try {
    const payload = await fetchJson<unknown>(`/api/planetary${suffix}`, {
      signal,
      timeoutMs: 7000,
      retries: 0,
    })
    const response = parseResponse(payload)
    if (!response || signal?.aborted) return null

    const previous = readPreviousSnapshot() ?? new Map<string, PreviousHazard>()
    const tagged = addNotices(response.hazards, response.nearby, previous)
    writeSnapshot(response.hazards.length ? response.hazards : response.nearby)
    return { ...response, ...tagged }
  } catch {
    return null
  }
}
