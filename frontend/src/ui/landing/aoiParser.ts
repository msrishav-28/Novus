/**
 * Pure parser for non-drag coordinate, bounding-box, and GeoJSON AOI entry in SearchBox
 * (WCAG 2.2 AA SC 2.5.7 Dragging Movements).
 *
 * Supports:
 *  - Decimal / DMS point coordinates (via `parseCoordinates` from `@/imagery`)
 *  - Bounding box coordinates: `minLon, minLat, maxLon, maxLat` (with optional brackets or `bbox:` prefix)
 *  - GeoJSON Point, MultiPoint, LineString, Polygon, MultiPolygon, GeometryCollection, Feature, FeatureCollection
 */
import { coordinateLabel, parseCoordinates } from '@/imagery'
import type { Place } from '@/types'

export type AoiInputKind = 'point' | 'bbox' | 'geojson-point' | 'geojson-polygon'

export type BboxTuple = [minLon: number, minLat: number, maxLon: number, maxLat: number]

export interface ParsedAoi {
  kind: AoiInputKind
  lat: number
  lon: number
  bbox?: BboxTuple
  /** GeoJSON geometry/object type (Point, Polygon, FeatureCollection, …) */
  geometryType?: string
  /** Optional sanitized name from GeoJSON Feature properties */
  name?: string
  /** Optional human detail (e.g. "4 vertices", "2 features") */
  detail?: string
}

export type AoiErrorCode = 'out-of-range' | 'invalid-bbox' | 'invalid-geojson'

export type AoiParseResult =
  | { status: 'empty' }
  | { status: 'query' }
  | { status: 'ok'; value: ParsedAoi }
  | { status: 'error'; code: AoiErrorCode }

const MAX_INPUT_CHARS = 512_000
const NUMBER_RE = /^[+-]?(?:\d+(?:\.\d+)?|\.\d+)$/
const TWO_NUMS_RE = /^([+-]?(?:\d+(?:\.\d+)?|\.\d+))\s*[,;]\s*([+-]?(?:\d+(?:\.\d+)?|\.\d+))$/

/** Normalize longitude to [-180, 180], avoiding -0. */
export function normalizeLon(lon: number): number {
  let l = ((((lon + 180) % 360) + 360) % 360) - 180
  if (l === -180 && lon > 0) l = 180
  return l === 0 ? 0 : l
}

function roundCoord(n: number): number {
  const r = Number(n.toFixed(6))
  return r === 0 ? 0 : r
}

function isValidLat(lat: number): boolean {
  return Number.isFinite(lat) && Math.abs(lat) <= 90
}

function isValidLon(lon: number): boolean {
  return Number.isFinite(lon) && Math.abs(lon) <= 180
}

/** Normalize regional digits, minus signs, Arabic punctuation, and bidi marks for numeric parsing. */
function normalizeNumericText(raw: string): string {
  return raw
    .replace(/[\u0660-\u0669\u06f0-\u06f9\u0966-\u096f]/g, (d) => {
      const c = d.codePointAt(0)!
      return String(c - (c >= 0x0966 ? 0x0966 : c >= 0x06f0 ? 0x06f0 : 0x0660))
    })
    .replace(/\u066b/g, '.')
    .replace(/\u060c/g, ',')
    .replace(/[\u061c\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, '')
    .normalize('NFKC')
    .trim()
    .replace(/[\u2212\u2013]/g, '-')
}

function sanitizeLabel(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined
  const clean = value
    .replace(/<\/?[^>]+>/g, '')
    .replace(/[<>]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
  if (!clean || !/[\p{L}\p{N}]/u.test(clean)) return undefined
  return clean.length > 80 ? `${clean.slice(0, 77).trimEnd()}...` : clean
}

function unwrapOuter(s: string, open: string, close: string): { text: string; unwrapped: boolean } {
  if (s.startsWith(open) && s.endsWith(close)) {
    return { text: s.slice(1, -1).trim(), unwrapped: true }
  }
  return { text: s, unwrapped: false }
}

/** Compute clean center of a [minLon, minLat, maxLon, maxLat] bounding box (handling antimeridian crossings). */
export function bboxCenter(bbox: BboxTuple): { lat: number; lon: number } | null {
  const [minLon, minLat, maxLon, maxLat] = bbox
  if (!isValidLon(minLon) || !isValidLon(maxLon) || !isValidLat(minLat) || !isValidLat(maxLat)) return null
  if (minLat > maxLat) return null
  let lon: number
  if (minLon <= maxLon) {
    lon = roundCoord((minLon + maxLon) / 2)
  } else {
    const antimeridianSpan = 360 - minLon + maxLon
    // Reject inverted boxes like [80, 20, 70, 30] whose wrap span exceeds half the globe.
    if (antimeridianSpan > 180) return null
    lon = roundCoord(normalizeLon(minLon + antimeridianSpan / 2))
  }
  const lat = roundCoord((minLat + maxLat) / 2)
  return { lat, lon }
}

/** Parse `minLon, minLat, maxLon, maxLat` (with optional `bbox:` prefix or `[...]` brackets). */
export function parseBbox(raw: string): { bbox: BboxTuple; lat: number; lon: number } | null | 'invalid' {
  let s = normalizeNumericText(raw)
  if (!s) return null
  let hinted = false
  const prefix = /^bbox\s*(?:[:=]\s*|\s+)/i.exec(s)
  if (prefix) {
    hinted = true
    s = s.slice(prefix[0].length).trim()
  }
  const sq = unwrapOuter(s, '[', ']')
  s = sq.text
  const paren = !sq.unwrapped ? unwrapOuter(s, '(', ')') : { text: s, unwrapped: false }
  s = paren.text
  const bracketed = sq.unwrapped || paren.unwrapped

  let parts: string[] | null = null
  if (s.includes(';')) {
    parts = s.split(';').map((p) => p.trim().replace(',', '.'))
  } else if (s.includes(',')) {
    parts = s.split(',').map((p) => p.trim())
  } else if (hinted || bracketed) {
    parts = s.split(/\s+/).map((p) => p.trim())
  }
  if (!parts) return null

  let nums: number[] | null = null
  if (parts.length === 4 || (parts.length === 6 && (hinted || bracketed))) {
    if (!parts.every((p) => NUMBER_RE.test(p))) return hinted || bracketed ? 'invalid' : null
    nums = parts.map(Number)
    if (nums.length === 6) nums = [nums[0], nums[1], nums[3], nums[4]]
  } else {
    return hinted ? 'invalid' : null
  }

  const bbox: BboxTuple = [nums[0], nums[1], nums[2], nums[3]]
  const center = bboxCenter(bbox)
  if (!center) return 'invalid'
  return { bbox, lat: center.lat, lon: center.lon }
}

interface Pt {
  lon: number
  lat: number
}

function readCoordPair(raw: unknown): Pt | null {
  if (!Array.isArray(raw) || raw.length < 2) return null
  const [lon, lat] = raw
  if (typeof lon !== 'number' || typeof lat !== 'number' || !isValidLon(lon) || !isValidLat(lat)) return null
  return { lon, lat }
}

/** Unwrap a ring or sequence of points continuously across ±180° relative to `anchorLon`. */
function unwrapPoints(raw: unknown[], anchorLon?: number): { pts: Pt[]; minLon: number; maxLon: number; minLat: number; maxLat: number } | null {
  const pts: Pt[] = []
  let prevLon = anchorLon
  let minLon = Infinity
  let maxLon = -Infinity
  let minLat = Infinity
  let maxLat = -Infinity

  for (const item of raw) {
    const p = readCoordPair(item)
    if (!p) return null
    let lon = p.lon
    if (prevLon !== undefined) {
      while (lon - prevLon > 180) lon -= 360
      while (lon - prevLon < -180) lon += 360
    }
    prevLon = lon
    pts.push({ lon, lat: p.lat })
    if (lon < minLon) minLon = lon
    if (lon > maxLon) maxLon = lon
    if (p.lat < minLat) minLat = p.lat
    if (p.lat > maxLat) maxLat = p.lat
  }
  if (!pts.length) return null
  return { pts, minLon, maxLon, minLat, maxLat }
}

function ringCentroid(rawRing: unknown): { lat: number; lon: number; area: number; bbox: BboxTuple; vertices: number; unwrappedLon: number } | null {
  if (!Array.isArray(rawRing) || rawRing.length < 3) return null
  const unpacked = unwrapPoints(rawRing)
  if (!unpacked) return null
  let { pts } = unpacked
  const { minLon, maxLon, minLat, maxLat } = unpacked

  if (pts.length > 3) {
    const first = pts[0]
    const last = pts[pts.length - 1]
    if (Math.abs(first.lon - last.lon) < 1e-12 && Math.abs(first.lat - last.lat) < 1e-12) {
      pts = pts.slice(0, -1)
    }
  }
  if (pts.length < 3) {
    const lon = (minLon + maxLon) / 2
    const lat = (minLat + maxLat) / 2
    return {
      lat: roundCoord(lat),
      lon: roundCoord(normalizeLon(lon)),
      unwrappedLon: lon,
      area: 0,
      bbox: [roundCoord(normalizeLon(minLon)), roundCoord(minLat), roundCoord(normalizeLon(maxLon)), roundCoord(maxLat)],
      vertices: pts.length,
    }
  }

  let area2 = 0
  let cx = 0
  let cy = 0
  for (let i = 0; i < pts.length; i++) {
    const p0 = pts[i]
    const p1 = pts[(i + 1) % pts.length]
    const cross = p0.lon * p1.lat - p1.lon * p0.lat
    area2 += cross
    cx += (p0.lon + p1.lon) * cross
    cy += (p0.lat + p1.lat) * cross
  }

  let lon: number
  let lat: number
  const area = Math.abs(area2) / 2
  if (Math.abs(area2) > 1e-12) {
    lon = cx / (3 * area2)
    lat = cy / (3 * area2)
    // Self-intersecting bowtie polygons can push the shoelace centroid outside their own bounds.
    if (lon < minLon - 1e-9 || lon > maxLon + 1e-9 || lat < minLat - 1e-9 || lat > maxLat + 1e-9) {
      lon = (minLon + maxLon) / 2
      lat = (minLat + maxLat) / 2
    }
  } else {
    lon = (minLon + maxLon) / 2
    lat = (minLat + maxLat) / 2
  }

  return {
    lat: roundCoord(Math.max(-90, Math.min(90, lat))),
    lon: roundCoord(normalizeLon(lon)),
    unwrappedLon: lon,
    area,
    bbox: [roundCoord(normalizeLon(minLon)), roundCoord(minLat), roundCoord(normalizeLon(maxLon)), roundCoord(maxLat)],
    vertices: pts.length,
  }
}

function parseGeometry(node: unknown, name?: string): ParsedAoi | null {
  if (!node || typeof node !== 'object') return null
  const g = node as Record<string, unknown>
  const type = g.type

  if (type === 'Point') {
    const p = readCoordPair(g.coordinates)
    if (!p) return null
    return {
      kind: 'geojson-point',
      lat: roundCoord(p.lat),
      lon: roundCoord(normalizeLon(p.lon)),
      geometryType: 'Point',
      ...(name ? { name } : {}),
    }
  }

  if (type === 'MultiPoint') {
    if (!Array.isArray(g.coordinates) || !g.coordinates.length) return null
    const unpacked = unwrapPoints(g.coordinates)
    if (!unpacked) return null
    if (unpacked.pts.length === 1) {
      return {
        kind: 'geojson-point',
        lat: roundCoord(unpacked.pts[0].lat),
        lon: roundCoord(normalizeLon(unpacked.pts[0].lon)),
        geometryType: 'MultiPoint',
        ...(name ? { name } : {}),
      }
    }
    const lon = unpacked.pts.reduce((s, p) => s + p.lon, 0) / unpacked.pts.length
    const lat = unpacked.pts.reduce((s, p) => s + p.lat, 0) / unpacked.pts.length
    return {
      kind: 'geojson-polygon',
      lat: roundCoord(lat),
      lon: roundCoord(normalizeLon(lon)),
      bbox: [roundCoord(normalizeLon(unpacked.minLon)), roundCoord(unpacked.minLat), roundCoord(normalizeLon(unpacked.maxLon)), roundCoord(unpacked.maxLat)],
      geometryType: 'MultiPoint',
      detail: `${unpacked.pts.length} points`,
      ...(name ? { name } : {}),
    }
  }

  if (type === 'LineString') {
    if (!Array.isArray(g.coordinates) || g.coordinates.length < 2) return null
    const unpacked = unwrapPoints(g.coordinates)
    if (!unpacked) return null
    const { pts, minLon, maxLon, minLat, maxLat } = unpacked
    let totalLen = 0
    let sumLon = 0
    let sumLat = 0
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1]
      const b = pts[i]
      const len = Math.hypot(b.lon - a.lon, b.lat - a.lat)
      totalLen += len
      sumLon += ((a.lon + b.lon) / 2) * len
      sumLat += ((a.lat + b.lat) / 2) * len
    }
    const lon = totalLen > 0 ? sumLon / totalLen : pts.reduce((s, p) => s + p.lon, 0) / pts.length
    const lat = totalLen > 0 ? sumLat / totalLen : pts.reduce((s, p) => s + p.lat, 0) / pts.length
    return {
      kind: 'geojson-polygon',
      lat: roundCoord(lat),
      lon: roundCoord(normalizeLon(lon)),
      bbox: [roundCoord(normalizeLon(minLon)), roundCoord(minLat), roundCoord(normalizeLon(maxLon)), roundCoord(maxLat)],
      geometryType: 'LineString',
      detail: `${pts.length} vertices`,
      ...(name ? { name } : {}),
    }
  }

  if (type === 'Polygon') {
    if (!Array.isArray(g.coordinates) || !g.coordinates.length) return null
    const res = ringCentroid(g.coordinates[0])
    if (!res) return null
    return {
      kind: 'geojson-polygon',
      lat: res.lat,
      lon: res.lon,
      bbox: res.bbox,
      geometryType: 'Polygon',
      detail: `${res.vertices} vertices`,
      ...(name ? { name } : {}),
    }
  }

  if (type === 'MultiPolygon') {
    if (!Array.isArray(g.coordinates) || !g.coordinates.length) return null
    const rings: NonNullable<ReturnType<typeof ringCentroid>>[] = []
    for (const poly of g.coordinates) {
      if (!Array.isArray(poly) || !poly.length) return null
      const res = ringCentroid(poly[0])
      if (!res) return null
      rings.push(res)
    }
    if (rings.length === 1) {
      const r = rings[0]
      return {
        kind: 'geojson-polygon',
        lat: r.lat,
        lon: r.lon,
        bbox: r.bbox,
        geometryType: 'MultiPolygon',
        detail: `${r.vertices} vertices`,
        ...(name ? { name } : {}),
      }
    }
    const totalArea = rings.reduce((s, r) => s + r.area, 0)
    const unwrapped = unwrapPoints(rings.map((r) => [r.lon, r.lat]))!
    const lon =
      totalArea > 1e-12
        ? rings.reduce((s, r, i) => s + unwrapped.pts[i].lon * r.area, 0) / totalArea
        : (unwrapped.minLon + unwrapped.maxLon) / 2
    const lat =
      totalArea > 1e-12
        ? rings.reduce((s, r, i) => s + unwrapped.pts[i].lat * r.area, 0) / totalArea
        : (unwrapped.minLat + unwrapped.maxLat) / 2
    return {
      kind: 'geojson-polygon',
      lat: roundCoord(lat),
      lon: roundCoord(normalizeLon(lon)),
      bbox: combinedBbox(rings.map((r) => r.bbox)),
      geometryType: 'MultiPolygon',
      detail: `${rings.length} polygons`,
      ...(name ? { name } : {}),
    }
  }

  if (type === 'GeometryCollection') {
    if (!Array.isArray(g.geometries) || !g.geometries.length) return null
    const items = g.geometries.map((child) => parseGeometry(child)).filter((x): x is ParsedAoi => !!x)
    if (items.length !== g.geometries.length) return null
    if (items.length === 1) return name ? { ...items[0], name } : items[0]
    return combineParsed(items, 'GeometryCollection', `${items.length} geometries`, name)
  }

  return null
}

function combinedBbox(boxes: BboxTuple[]): BboxTuple | undefined {
  if (!boxes.length) return undefined
  const corners: Pt[] = []
  for (const [minLon, minLat, maxLon, maxLat] of boxes) {
    corners.push({ lon: minLon, lat: minLat }, { lon: maxLon, lat: maxLat })
  }
  const unpacked = unwrapPoints(corners.map((c) => [c.lon, c.lat]))
  if (!unpacked) return undefined
  return [roundCoord(normalizeLon(unpacked.minLon)), roundCoord(unpacked.minLat), roundCoord(normalizeLon(unpacked.maxLon)), roundCoord(unpacked.maxLat)]
}

function combineParsed(items: ParsedAoi[], geometryType: string, detail: string, name?: string): ParsedAoi {
  const pts = items.map((x) => [x.lon, x.lat])
  const unpacked = unwrapPoints(pts)!
  const boxes = items.map((x) => x.bbox ?? ([x.lon, x.lat, x.lon, x.lat] as BboxTuple))
  const bbox = combinedBbox(boxes)
  const center = bbox ? bboxCenter(bbox) : null
  const lon = center ? center.lon : roundCoord(normalizeLon((unpacked.minLon + unpacked.maxLon) / 2))
  const lat = center ? center.lat : roundCoord((unpacked.minLat + unpacked.maxLat) / 2)
  return {
    kind: 'geojson-polygon',
    lat,
    lon,
    bbox,
    geometryType,
    detail,
    ...(name ? { name } : {}),
  }
}

function parseBboxField(raw: unknown): { bbox: BboxTuple; lat: number; lon: number } | null {
  if (!Array.isArray(raw) || (raw.length !== 4 && raw.length !== 6)) return null
  if (!raw.every((n) => typeof n === 'number' && Number.isFinite(n))) return null
  const bbox: BboxTuple = raw.length === 6 ? [raw[0], raw[1], raw[3], raw[4]] : [raw[0], raw[1], raw[2], raw[3]]
  const center = bboxCenter(bbox)
  return center ? { bbox, ...center } : null
}

function featureName(props: unknown): string | undefined {
  if (!props || typeof props !== 'object') return undefined
  const p = props as Record<string, unknown>
  return sanitizeLabel(p.name) ?? sanitizeLabel(p.title) ?? sanitizeLabel(p.label) ?? sanitizeLabel(p.aoiName)
}

function parseGeoJsonObject(obj: unknown): ParsedAoi | null {
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return null
  const o = obj as Record<string, unknown>
  if (o.type === 'Feature' || (o.type === undefined && o.geometry !== undefined)) {
    const name = featureName(o.properties)
    if (o.geometry) {
      const parsed = parseGeometry(o.geometry, name)
      if (!parsed) return null
      if (!parsed.bbox && o.bbox) {
        const bf = parseBboxField(o.bbox)
        if (bf) parsed.bbox = bf.bbox
      }
      return parsed
    }
    if (o.geometry === null && o.bbox) {
      const bf = parseBboxField(o.bbox)
      if (!bf) return null
      return {
        kind: 'bbox',
        lat: bf.lat,
        lon: bf.lon,
        bbox: bf.bbox,
        geometryType: 'Feature',
        ...(name ? { name } : {}),
      }
    }
    return null
  }

  if (o.type === 'FeatureCollection') {
    if (!Array.isArray(o.features) || !o.features.length) return null
    const items = o.features.map((f) => parseGeoJsonObject(f)).filter((x): x is ParsedAoi => !!x)
    if (!items.length) return null
    if (items.length === 1) return items[0]
    return combineParsed(items, 'FeatureCollection', `${items.length} features`)
  }

  // Allow bare bbox object `{"bbox": [minLon, minLat, maxLon, maxLat]}`.
  if (o.type === undefined && o.bbox !== undefined) {
    const bf = parseBboxField(o.bbox)
    if (!bf) return null
    const name = featureName(o.properties)
    return {
      kind: 'bbox',
      lat: bf.lat,
      lon: bf.lon,
      bbox: bf.bbox,
      ...(name ? { name } : {}),
    }
  }

  // Allow partial geometry objects with `coordinates` and `type`.
  return parseGeometry(o)
}

/** Parse GeoJSON Point / Polygon / Feature / FeatureCollection snippets in pure TS. */
export function parseGeoJson(raw: string): ParsedAoi | null {
  const trimmed = raw.trim()
  if (trimmed.length > MAX_INPUT_CHARS) return null
  const candidate = trimmed.startsWith('{') ? trimmed : trimmed.startsWith('"') ? `{${trimmed}}` : null
  if (!candidate) return null
  let json: unknown
  try {
    json = JSON.parse(candidate)
  } catch {
    return null
  }
  return parseGeoJsonObject(json)
}

/**
 * Classify and parse any operator SearchBox input:
 *  - GeoJSON snippet (`{ ... }`)
 *  - Bounding box (`minLon, minLat, maxLon, maxLat`)
 *  - Point coordinates (`25.1124, 55.1390`, `(25.1124, 55.1390)`, DMS, N/S/E/W)
 *  - Structured/numeric errors vs plain place search text
 */
export function parseAoiInput(raw: string): AoiParseResult {
  const trimmed = raw.trim()
  if (!trimmed) return { status: 'empty' }
  if (trimmed.length > MAX_INPUT_CHARS) return { status: 'error', code: 'invalid-geojson' }

  if (trimmed.startsWith('{') || trimmed.startsWith('"type"') || trimmed.startsWith('"geometry"')) {
    const geo = parseGeoJson(trimmed)
    return geo ? { status: 'ok', value: geo } : { status: 'error', code: 'invalid-geojson' }
  }

  const bbox = parseBbox(trimmed)
  if (bbox === 'invalid') return { status: 'error', code: 'invalid-bbox' }
  if (bbox) {
    return {
      status: 'ok',
      value: {
        kind: 'bbox',
        lat: bbox.lat,
        lon: bbox.lon,
        bbox: bbox.bbox,
      },
    }
  }

  if (trimmed.startsWith('[')) return { status: 'error', code: 'invalid-bbox' }

  const norm = normalizeNumericText(trimmed)
  const unwrapped = unwrapOuter(norm, '(', ')')
  const coords = parseCoordinates(unwrapped.unwrapped ? unwrapped.text : trimmed)
  if (coords) {
    return {
      status: 'ok',
      value: {
        kind: 'point',
        lat: roundCoord(coords.lat),
        lon: roundCoord(normalizeLon(coords.lon)),
      },
    }
  }

  // Catch clearly out-of-range coordinate pairs like "95.0, 200.0" without hitting geocoders.
  if (TWO_NUMS_RE.test(unwrapped.text)) return { status: 'error', code: 'out-of-range' }

  return { status: 'query' }
}

function fmtBboxCoord(n: number): string {
  const r = Number(n.toFixed(4))
  return String(r === 0 ? 0 : r)
}

export function formatBboxRange(bbox: BboxTuple): string {
  return `${fmtBboxCoord(bbox[0])}, ${fmtBboxCoord(bbox[1])} → ${fmtBboxCoord(bbox[2])}, ${fmtBboxCoord(bbox[3])}`
}

/** Build a Place for a parsed coordinate, bounding box, or GeoJSON AOI. */
export function aoiToPlace(aoi: ParsedAoi): Place {
  const coordLabel = coordinateLabel(aoi.lat, aoi.lon)
  const label = aoi.name ?? coordLabel
  let sublabel: string | undefined
  if (aoi.kind === 'bbox' && aoi.bbox) {
    sublabel = `Bounding box center · ${formatBboxRange(aoi.bbox)}`
  } else if (aoi.kind === 'geojson-point') {
    sublabel = aoi.geometryType === 'MultiPoint' ? 'GeoJSON MultiPoint center' : 'GeoJSON Point'
  } else if (aoi.kind === 'geojson-polygon') {
    const kind = aoi.geometryType ?? 'Polygon'
    const role = kind === 'FeatureCollection' || kind === 'GeometryCollection' ? 'center' : 'centroid'
    sublabel = `GeoJSON ${kind} ${role}${aoi.detail ? ` · ${aoi.detail}` : ''}`
  } else {
    sublabel = 'Coordinates'
  }
  return {
    lat: aoi.lat,
    lon: aoi.lon,
    label,
    sublabel,
    source: 'search',
  }
}

/** Concise mono status text for Field's aria-live="polite" readout. */
export function aoiStatusLabel(aoi: ParsedAoi): string {
  const coord = coordinateLabel(aoi.lat, aoi.lon)
  if (aoi.kind === 'bbox') return `BBox · ${coord}`
  if (aoi.kind === 'geojson-point') return `GeoJSON Point · ${coord}`
  if (aoi.kind === 'geojson-polygon') return `GeoJSON ${aoi.geometryType ?? 'Polygon'} · ${coord}`
  return `Coordinates · ${coord}`
}

/** Clear accessible label for a parsed AOI suggestion option. */
export function aoiOptionAriaLabel(aoi: ParsedAoi, place: Place): string {
  const coord = coordinateLabel(aoi.lat, aoi.lon)
  const parts: string[] = []
  if (aoi.name) parts.push(aoi.name)
  if (place.sublabel) parts.push(place.sublabel)
  parts.push(coord)
  return parts.join(', ')
}

export function aoiErrorText(code: AoiErrorCode): string {
  switch (code) {
    case 'invalid-bbox':
      return 'Invalid bounding box (minLon, minLat, maxLon, maxLat)'
    case 'invalid-geojson':
      return 'Invalid GeoJSON (Point, Polygon, or Feature)'
    case 'out-of-range':
      return 'Coordinates out of range (lat ±90°, lon ±180°)'
  }
}
