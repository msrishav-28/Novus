import { describe, expect, it } from 'vitest'
import { aoiErrorText, aoiOptionAriaLabel, aoiStatusLabel, aoiToPlace, bboxCenter, parseAoiInput, parseBbox, parseGeoJson } from './aoiParser'

describe('parseAoiInput: decimal and DMS coordinates', () => {
  it('parses decimal coordinates like 25.1124, 55.1390', () => {
    expect(parseAoiInput('25.1124, 55.1390')).toEqual({
      status: 'ok',
      value: { kind: 'point', lat: 25.1124, lon: 55.139 },
    })
    expect(parseAoiInput('(25.1124, 55.1390)')).toEqual({
      status: 'ok',
      value: { kind: 'point', lat: 25.1124, lon: 55.139 },
    })
    expect(parseAoiInput('43.4723°N 80.5449°W')).toEqual({
      status: 'ok',
      value: { kind: 'point', lat: 43.4723, lon: -80.5449 },
    })
  })

  it('rejects out-of-range numeric pairs without sending to geocoders', () => {
    expect(parseAoiInput('95.0, 200.0')).toEqual({ status: 'error', code: 'out-of-range' })
    expect(aoiErrorText('out-of-range')).toContain('±90')
  })

  it('leaves ordinary place queries and addresses as query', () => {
    expect(parseAoiInput('Waterloo')).toEqual({ status: 'query' })
    expect(parseAoiInput('10 Downing St')).toEqual({ status: 'query' })
    expect(parseAoiInput('43 28 80 32')).toEqual({ status: 'query' })
    expect(parseAoiInput('   ')).toEqual({ status: 'empty' })
  })
})

describe('parseBbox & bboxCenter: minLon, minLat, maxLon, maxLat', () => {
  it('computes clean bbox center for comma, bracket, semicolon, and prefixed bounding boxes', () => {
    expect(parseAoiInput('55.10, 25.05, 55.20, 25.18')).toEqual({
      status: 'ok',
      value: { kind: 'bbox', lat: 25.115, lon: 55.15, bbox: [55.1, 25.05, 55.2, 25.18] },
    })
    expect(parseAoiInput('[-80.60, 43.40, -80.45, 43.52]')).toEqual({
      status: 'ok',
      value: { kind: 'bbox', lat: 43.46, lon: -80.525, bbox: [-80.6, 43.4, -80.45, 43.52] },
    })
    expect(parseAoiInput('bbox: 55.10 25.05 55.20 25.18')).toEqual({
      status: 'ok',
      value: { kind: 'bbox', lat: 25.115, lon: 55.15, bbox: [55.1, 25.05, 55.2, 25.18] },
    })
    expect(parseAoiInput('55,10; 25,05; 55,20; 25,18')).toEqual({
      status: 'ok',
      value: { kind: 'bbox', lat: 25.115, lon: 55.15, bbox: [55.1, 25.05, 55.2, 25.18] },
    })
    expect(parseAoiInput('bbox=[-80.60, 43.40, 10, -80.45, 43.52, 200]')).toEqual({
      status: 'ok',
      value: { kind: 'bbox', lat: 43.46, lon: -80.525, bbox: [-80.6, 43.4, -80.45, 43.52] },
    })
  })

  it('handles antimeridian-crossing bounding boxes accurately', () => {
    expect(bboxCenter([178, -20, -178, -15])).toEqual({ lat: -17.5, lon: 180 })
    expect(bboxCenter([176, -18, -178, -16])).toEqual({ lat: -17, lon: 179 })
  })

  it('rejects inverted or out-of-range bounding boxes', () => {
    expect(parseBbox('80, 20, 70, 30')).toBe('invalid')
    expect(parseBbox('10, 40, 20, 30')).toBe('invalid')
    expect(parseBbox('10, 20, 190, 30')).toBe('invalid')
    expect(parseAoiInput('80, 20, 70, 30')).toEqual({ status: 'error', code: 'invalid-bbox' })
  })
})

describe('parseGeoJson: Point, Polygon, MultiPolygon, Feature, FeatureCollection', () => {
  it('extracts [lon, lat] from GeoJSON Point', () => {
    const res = parseAoiInput('{"type":"Point","coordinates":[55.1390,25.1124]}')
    expect(res).toEqual({
      status: 'ok',
      value: { kind: 'geojson-point', lat: 25.1124, lon: 55.139, geometryType: 'Point' },
    })
  })

  it('computes area-weighted shoelace centroid for GeoJSON Polygon', () => {
    const poly = JSON.stringify({
      type: 'Polygon',
      coordinates: [
        [
          [55.1, 25.05],
          [55.2, 25.05],
          [55.2, 25.18],
          [55.1, 25.18],
          [55.1, 25.05],
        ],
      ],
    })
    const res = parseAoiInput(poly)
    expect(res).toEqual({
      status: 'ok',
      value: {
        kind: 'geojson-polygon',
        lat: 25.115,
        lon: 55.15,
        bbox: [55.1, 25.05, 55.2, 25.18],
        geometryType: 'Polygon',
        detail: '4 vertices',
      },
    })
  })

  it('uses area weighting rather than biased vertex density for polygons', () => {
    // Cluster extra collinear vertices along the west edge (lon=0): true geometric center is still (5, 5).
    const poly = JSON.stringify({
      type: 'Polygon',
      coordinates: [
        [
          [0, 0],
          [10, 0],
          [10, 10],
          [0, 10],
          [0, 8],
          [0, 6],
          [0, 4],
          [0, 2],
          [0, 0],
        ],
      ],
    })
    const parsed = parseGeoJson(poly)
    expect(parsed).not.toBeNull()
    expect(parsed!.lon).toBeCloseTo(5, 5)
    expect(parsed!.lat).toBeCloseTo(5, 5)
  })

  it('unwraps antimeridian-crossing polygons cleanly', () => {
    const poly = JSON.stringify({
      type: 'Polygon',
      coordinates: [
        [
          [178, -20],
          [-178, -20],
          [-178, -16],
          [178, -16],
          [178, -20],
        ],
      ],
    })
    const parsed = parseGeoJson(poly)
    expect(parsed).toMatchObject({ kind: 'geojson-polygon', lat: -18, lon: 180 })
  })

  it('extracts Feature name, sanitizes HTML, and handles geometry:null + bbox', () => {
    const feat = JSON.stringify({
      type: 'Feature',
      properties: { name: ' <b>Port Jebel Ali</b> AOI ' },
      geometry: {
        type: 'Polygon',
        coordinates: [
          [
            [55.0, 24.95],
            [55.1, 24.95],
            [55.1, 25.05],
            [55.0, 25.05],
            [55.0, 24.95],
          ],
        ],
      },
    })
    const res = parseAoiInput(feat)
    expect(res).toMatchObject({
      status: 'ok',
      value: {
        kind: 'geojson-polygon',
        lat: 25,
        lon: 55.05,
        name: 'Port Jebel Ali AOI',
        geometryType: 'Polygon',
      },
    })

    const bboxFeat = JSON.stringify({
      type: 'Feature',
      properties: { title: 'Red Sea Sector' },
      geometry: null,
      bbox: [38.0, 20.0, 39.0, 21.0],
    })
    expect(parseGeoJson(bboxFeat)).toMatchObject({
      kind: 'bbox',
      lat: 20.5,
      lon: 38.5,
      name: 'Red Sea Sector',
    })
  })

  it('handles FeatureCollection, MultiPolygon, LineString, and bare geometry snippets', () => {
    const fc = JSON.stringify({
      type: 'FeatureCollection',
      features: [
        { type: 'Feature', geometry: { type: 'Point', coordinates: [10, 20] }, properties: {} },
        { type: 'Feature', geometry: { type: 'Point', coordinates: [14, 24] }, properties: {} },
      ],
    })
    expect(parseGeoJson(fc)).toMatchObject({
      kind: 'geojson-polygon',
      lat: 22,
      lon: 12,
      geometryType: 'FeatureCollection',
      detail: '2 features',
    })

    const mp = JSON.stringify({
      type: 'MultiPolygon',
      coordinates: [
        [[[0, 0], [2, 0], [2, 2], [0, 2], [0, 0]]],
        [[[10, 10], [12, 10], [12, 12], [10, 12], [10, 10]]],
      ],
    })
    expect(parseGeoJson(mp)).toMatchObject({
      kind: 'geojson-polygon',
      lat: 6,
      lon: 6,
      geometryType: 'MultiPolygon',
      detail: '2 polygons',
    })

    const line = JSON.stringify({
      type: 'LineString',
      coordinates: [
        [10, 20],
        [12, 22],
      ],
    })
    expect(parseGeoJson(line)).toMatchObject({
      kind: 'geojson-polygon',
      lat: 21,
      lon: 11,
      geometryType: 'LineString',
    })

    expect(parseGeoJson('"type":"Point","coordinates":[55.139,25.1124]')).toMatchObject({
      kind: 'geojson-point',
      lat: 25.1124,
      lon: 55.139,
    })
  })

  it('rejects malformed or out-of-range GeoJSON', () => {
    expect(parseAoiInput('{"type":"Point","coordinates":[200,25]}')).toEqual({ status: 'error', code: 'invalid-geojson' })
    expect(parseAoiInput('{"type":"Polygon","coordinates":[]}')).toEqual({ status: 'error', code: 'invalid-geojson' })
    expect(parseAoiInput('{broken')).toEqual({ status: 'error', code: 'invalid-geojson' })
  })
})

describe('Place and accessible feedback formatting', () => {
  it('builds clear Place labels, status labels, and option aria-labels', () => {
    const bboxParsed = parseAoiInput('55.10, 25.05, 55.20, 25.18')
    expect(bboxParsed.status).toBe('ok')
    if (bboxParsed.status === 'ok') {
      const place = aoiToPlace(bboxParsed.value)
      expect(place).toEqual({
        lat: 25.115,
        lon: 55.15,
        label: '25.1150°N 55.1500°E',
        sublabel: 'Bounding box center · 55.1, 25.05 → 55.2, 25.18',
        source: 'search',
      })
      expect(aoiStatusLabel(bboxParsed.value)).toBe('BBox · 25.1150°N 55.1500°E')
      expect(aoiOptionAriaLabel(bboxParsed.value, place)).toContain('Bounding box center')
      expect(aoiOptionAriaLabel(bboxParsed.value, place)).toContain('25.1150°N 55.1500°E')
    }

    const polyParsed = parseAoiInput(
      '{"type":"Feature","properties":{"name":"Dubai Port"},"geometry":{"type":"Point","coordinates":[55.139,25.1124]}}',
    )
    expect(polyParsed.status).toBe('ok')
    if (polyParsed.status === 'ok') {
      const place = aoiToPlace(polyParsed.value)
      expect(place).toEqual({
        lat: 25.1124,
        lon: 55.139,
        label: 'Dubai Port',
        sublabel: 'GeoJSON Point',
        source: 'search',
      })
      expect(aoiStatusLabel(polyParsed.value)).toBe('GeoJSON Point · 25.1124°N 55.1390°E')
      expect(aoiOptionAriaLabel(polyParsed.value, place)).toBe('Dubai Port, GeoJSON Point, 25.1124°N 55.1390°E')
    }
  })
})
