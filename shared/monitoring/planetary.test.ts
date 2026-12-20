import { describe, expect, it, vi } from 'vitest'
import {
  KIND_CODES,
  SEVERITY_LABELS,
  climateIndicators,
  deriveExtremeTemp,
  diffPlanetaryHazards,
  distanceKmBetween,
  fetchAllPlanetaryHazards,
  fetchEonetHazards,
  fetchUsgsEarthquakes,
  filterHazardsNear,
  mergePlanetaryFeed,
  parseEonetEvents,
  parseUsgsGeoJson,
  rankPlanetaryNotices,
  type PlanetaryHazardEvent,
  type PlanetaryNotice,
} from './planetary.js'

const NOW = 1_700_000_000_000

function ev(overrides: Partial<PlanetaryHazardEvent> = {}): PlanetaryHazardEvent {
  return {
    id: 'usgs:test',
    kind: 'earthquake',
    lat: 10,
    lng: 20,
    title: 'M5.0 test',
    severity: 4,
    magnitude: 5.0,
    magnitudeUnit: 'Mw',
    source: 'USGS',
    observedAt: NOW - 1000,
    url: 'https://example.test',
    ...overrides,
  }
}

describe('KIND_CODES / SEVERITY_LABELS', () => {
  it('exports terse ASCII kind codes with no emoji', () => {
    expect(KIND_CODES.earthquake).toBe('EQ')
    expect(KIND_CODES.wildfire).toBe('WF')
    expect(KIND_CODES.volcano).toBe('VC')
    expect(KIND_CODES.severeStorm).toBe('ST')
    expect(KIND_CODES.flood).toBe('FL')
    expect(KIND_CODES.landslide).toBe('LS')
    expect(KIND_CODES.drought).toBe('DR')
    expect(KIND_CODES.seaLakeIce).toBe('IC')
    expect(KIND_CODES.dustHaze).toBe('HZ')
    expect(KIND_CODES.extremeHeat).toBe('HT')
    expect(KIND_CODES.extremeCold).toBe('CL')
    expect(KIND_CODES.globalWarming).toBe('GW')
    expect(KIND_CODES.ozone).toBe('OZ')
    for (const code of Object.values(KIND_CODES)) {
      expect(code).toMatch(/^[A-Z]{2}$/)
    }
  })

  it('exports severity labels 1-5', () => {
    expect(SEVERITY_LABELS[1]).toBe('LOW')
    expect(SEVERITY_LABELS[2]).toBe('MODERATE')
    expect(SEVERITY_LABELS[3]).toBe('HIGH')
    expect(SEVERITY_LABELS[4]).toBe('SEVERE')
    expect(SEVERITY_LABELS[5]).toBe('CRITICAL')
  })
})

describe('parseUsgsGeoJson', () => {
  it('normalizes USGS GeoJSON features into PlanetaryHazardEvent', () => {
    const data = {
      features: [
        {
          id: 'nc1',
          properties: { mag: 5.2, place: '10km NE of Napa', time: NOW, url: 'https://usgs.test/nc1' },
          geometry: { coordinates: [-122.2, 38.3, 5.0] },
        },
        {
          id: 'nc2',
          properties: { mag: 1.1, place: 'Tiny quake', time: NOW - 1000, url: null },
          geometry: { coordinates: [-120.0, 35.0, 2.0] },
        },
      ],
    }
    const out = parseUsgsGeoJson(data, NOW)
    expect(out).toHaveLength(2)
    expect(out[0]).toMatchObject({
      id: 'usgs:nc1',
      kind: 'earthquake',
      lat: 38.3,
      lng: -122.2,
      title: '10km NE of Napa',
      severity: 4,
      magnitude: 5.2,
      magnitudeUnit: 'Mw',
      source: 'USGS',
      observedAt: NOW,
      url: 'https://usgs.test/nc1',
    })
    expect(out[1].severity).toBe(1)
  })

  it('maps magnitude boundaries to severity bands', () => {
    const mk = (mag: number) => ({
      features: [{ id: String(mag), properties: { mag, place: 'x', time: NOW }, geometry: { coordinates: [0, 0] } }],
    })
    expect(parseUsgsGeoJson(mk(6.0))[0].severity).toBe(5)
    expect(parseUsgsGeoJson(mk(5.0))[0].severity).toBe(4)
    expect(parseUsgsGeoJson(mk(4.0))[0].severity).toBe(3)
    expect(parseUsgsGeoJson(mk(2.5))[0].severity).toBe(2)
    expect(parseUsgsGeoJson(mk(1.0))[0].severity).toBe(1)
  })

  it('skips malformed features and tolerates junk input', () => {
    expect(parseUsgsGeoJson(null)).toEqual([])
    expect(parseUsgsGeoJson({})).toEqual([])
    const data = {
      features: [
        { id: 'bad1', properties: { mag: null, place: 'x' }, geometry: { coordinates: [0, 0] } },
        { id: 'bad2', properties: { mag: 2.0, place: 'x' }, geometry: { coordinates: [0] } },
        { id: 'bad3', properties: { mag: 2.0, place: 'x' }, geometry: null },
        { id: 'ok', properties: { mag: 2.0, place: 'ok', time: NOW }, geometry: { coordinates: [1, 2] } },
      ],
    }
    const out = parseUsgsGeoJson(data)
    expect(out).toHaveLength(1)
    expect(out[0].id).toBe('usgs:ok')
  })

  it('uses nowMs fallback when time is missing', () => {
    const out = parseUsgsGeoJson(
      { features: [{ id: 'x', properties: { mag: 3.0, place: 'p' }, geometry: { coordinates: [1, 2] } }] },
      12345,
    )
    expect(out[0].observedAt).toBe(12345)
  })
})

describe('parseEonetEvents', () => {
  it('normalizes EONET events, maps categories, uses latest geometry point', () => {
    const data = {
      events: [
        {
          id: 'EONET_1',
          title: 'Big Fire',
          categories: [{ id: 'wildfires', title: 'Wildfires' }],
          sources: [{ url: 'https://src.test/fire' }],
          geometry: [
            { date: '2026-05-01T00:00:00Z', type: 'Point', magnitudeValue: 500, magnitudeUnit: 'acres', coordinates: [10, 20] },
            { date: '2026-05-02T00:00:00Z', type: 'Point', magnitudeValue: 12000, magnitudeUnit: 'acres', coordinates: [11, 21] },
          ],
        },
      ],
    }
    const out = parseEonetEvents(data)
    expect(out).toHaveLength(1)
    expect(out[0]).toMatchObject({
      id: 'eonet:EONET_1',
      kind: 'wildfire',
      lat: 21,
      lng: 11,
      title: 'Big Fire',
      source: 'EONET',
      magnitude: 12000,
      magnitudeUnit: 'acres',
      url: 'https://src.test/fire',
    })
    expect(out[0].severity).toBe(4)
    expect(out[0].observedAt).toBe(Date.parse('2026-05-02T00:00:00Z'))
  })

  it('maps all supported EONET categories to kinds', () => {
    const cats: Array<[string, string]> = [
      ['wildfires', 'wildfire'],
      ['volcanoes', 'volcano'],
      ['severeStorms', 'severeStorm'],
      ['floods', 'flood'],
      ['landslides', 'landslide'],
      ['drought', 'drought'],
      ['seaLakeIce', 'seaLakeIce'],
      ['dustHaze', 'dustHaze'],
      ['earthquakes', 'earthquake'],
    ]
    for (const [cat, kind] of cats) {
      const out = parseEonetEvents({
        events: [{ id: cat, title: cat, categories: [{ id: cat }], geometry: [{ date: '2026-01-01T00:00:00Z', coordinates: [1, 2] }] }],
      })
      expect(out[0].kind).toBe(kind)
    }
  })

  it('skips unsupported categories and malformed geometry', () => {
    const data = {
      events: [
        { id: 'skip1', categories: [{ id: 'tempExtremes' }], geometry: [{ coordinates: [1, 2] }] },
        { id: 'skip2', categories: [{ id: 'wildfires' }], geometry: [] },
        { id: 'skip3', categories: [{ id: 'wildfires' }], geometry: [{ coordinates: 'nope' }] },
        { id: 'ok', title: 'Ok', categories: [{ id: 'volcanoes' }], geometry: [{ date: '2026-01-01T00:00:00Z', coordinates: [5, 6] }] },
      ],
    }
    const out = parseEonetEvents(data)
    expect(out.map((e) => e.id)).toEqual(['eonet:ok'])
  })

  it('computes polygon centroid for non-point geometry', () => {
    const data = {
      events: [
        {
          id: 'poly',
          title: 'Ice',
          categories: [{ id: 'seaLakeIce' }],
          geometry: [
            {
              date: '2026-01-01T00:00:00Z',
              type: 'Polygon',
              coordinates: [[[10, 10], [20, 10], [20, 20], [10, 20], [10, 10]]],
            },
          ],
        },
      ],
    }
    const out = parseEonetEvents(data)
    expect(out).toHaveLength(1)
    expect(out[0].lng).toBeCloseTo(14)
    expect(out[0].lat).toBeCloseTo(14)
  })

  it('uses magnitude-based severity for storms and default for unknown', () => {
    const storm = parseEonetEvents({
      events: [{ id: 's', title: 'Storm', categories: [{ id: 'severeStorms' }], geometry: [{ date: '2026-01-01T00:00:00Z', magnitudeValue: 120, magnitudeUnit: 'kts', coordinates: [0, 0] }] }],
    })
    expect(storm[0].severity).toBe(5)
    const drought = parseEonetEvents({
      events: [{ id: 'd', title: 'Drought', categories: [{ id: 'drought' }], geometry: [{ date: '2026-01-01T00:00:00Z', coordinates: [0, 0] }] }],
    })
    expect(drought[0].severity).toBe(2) // default for drought
  })

  it('tolerates junk input and bad dates', () => {
    expect(parseEonetEvents(null)).toEqual([])
    expect(parseEonetEvents({})).toEqual([])
    const out = parseEonetEvents({
      events: [{ id: 'x', title: 'X', categories: [{ id: 'floods' }], geometry: [{ date: 'not-a-date', coordinates: [1, 2] }] }],
    }, 777)
    expect(out[0].observedAt).toBe(777)
  })
})

describe('fetch adapters', () => {
  it('fetchUsgsEarthquakes uses injected fetchFn and returns parsed events', async () => {
    const fetchFn = vi.fn(async () => ({
      ok: true,
      json: async () => ({ features: [{ id: 'a', properties: { mag: 4.2, place: 'P', time: NOW }, geometry: { coordinates: [1, 2] } }] }),
    })) as unknown as typeof fetch
    const out = await fetchUsgsEarthquakes(fetchFn)
    expect(fetchFn).toHaveBeenCalledOnce()
    expect(out).toHaveLength(1)
    expect(out[0].source).toBe('USGS')
  })

  it('fetchUsgsEarthquakes returns [] on non-ok or throw', async () => {
    const bad = vi.fn(async () => ({ ok: false })) as unknown as typeof fetch
    expect(await fetchUsgsEarthquakes(bad)).toEqual([])
    const throwing = vi.fn(async () => { throw new Error('net') }) as unknown as typeof fetch
    expect(await fetchUsgsEarthquakes(throwing)).toEqual([])
  })

  it('fetchEonetHazards uses injected fetchFn and returns parsed events', async () => {
    const fetchFn = vi.fn(async () => ({
      ok: true,
      json: async () => ({ events: [{ id: 'e', title: 'V', categories: [{ id: 'volcanoes' }], geometry: [{ date: '2026-01-01T00:00:00Z', coordinates: [3, 4] }] }] }),
    })) as unknown as typeof fetch
    const out = await fetchEonetHazards(fetchFn)
    expect(out[0].source).toBe('EONET')
  })

  it('fetchAllPlanetaryHazards aggregates and reports per-source status', async () => {
    const fetchFn = vi.fn(async (url: string) => {
      if (url.includes('usgs')) {
        return { ok: true, json: async () => ({ features: [{ id: 'q', properties: { mag: 3.0, place: 'Q', time: NOW }, geometry: { coordinates: [1, 2] } }] }) }
      }
      return { ok: false, json: async () => ({}) }
    }) as unknown as typeof fetch
    const res = await fetchAllPlanetaryHazards(fetchFn)
    expect(res.hazards).toHaveLength(1)
    expect(res.sourceOk).toEqual({ USGS: true, EONET: false })
  })
})

describe('climate helpers', () => {
  it('deriveExtremeTemp emits heat and cold hazards with thresholds', () => {
    const out = deriveExtremeTemp([
      { city: 'Hotville', lat: 1, lon: 2, temp: 46 },
      { city: 'Mild', lat: 3, lon: 4, temp: 20 },
      { city: 'Freezing', lat: 5, lon: 6, temp: -31 },
    ], NOW)
    expect(out).toHaveLength(2)
    const heat = out.find((e) => e.kind === 'extremeHeat')!
    expect(heat).toMatchObject({ id: 'extreme:heat:Hotville', source: 'Open-Meteo', observedAt: NOW, magnitude: 46, magnitudeUnit: 'C' })
    expect(heat.severity).toBeGreaterThanOrEqual(4)
    const cold = out.find((e) => e.kind === 'extremeCold')!
    expect(cold).toMatchObject({ id: 'extreme:cold:Freezing', source: 'Open-Meteo', magnitude: -31 })
    expect(cold.severity).toBe(4)
  })

  it('climateIndicators returns INDICATOR provenance entries', () => {
    const out = climateIndicators(NOW)
    expect(out.length).toBeGreaterThan(0)
    expect(out.every((e) => e.source === 'INDICATOR')).toBe(true)
    expect(out.some((e) => e.kind === 'globalWarming')).toBe(true)
    expect(out.some((e) => e.kind === 'ozone')).toBe(true)
    expect(out.every((e) => e.observedAt === NOW)).toBe(true)
    // stable ids
    expect(new Set(out.map((e) => e.id)).size).toBe(out.length)
  })
})
describe('diffPlanetaryHazards / noticing', () => {
  it('emits "new" for unseen events at/above min severity and tracks index', () => {
    const next = [ev({ id: 'a', severity: 3 }), ev({ id: 'b', severity: 1 })]
    const res = diffPlanetaryHazards(new Map(), next, NOW, { minSeverityForNew: 2 })
    expect(res.notices.map((n) => n.id)).toEqual(['a'])
    expect(res.notices[0].reason).toBe('new')
    expect(res.index.size).toBe(2)
  })

  it('suppresses unchanged lingering events (no notice)', () => {
    const prev = new Map([['a', ev({ id: 'a', severity: 3, magnitude: 5.0 })]])
    const next = [ev({ id: 'a', severity: 3, magnitude: 5.0 })]
    const res = diffPlanetaryHazards(prev, next, NOW)
    expect(res.notices).toEqual([])
  })

  it('emits escalating when severity band rises', () => {
    const prev = new Map([['a', ev({ id: 'a', severity: 3, magnitude: 5.0 })]])
    const next = [ev({ id: 'a', severity: 4, magnitude: 5.1 })]
    const res = diffPlanetaryHazards(prev, next, NOW)
    expect(res.notices).toHaveLength(1)
    expect(res.notices[0].reason).toBe('escalating')
    expect(res.notices[0].severity).toBe(4)
  })

  it('emits worsening when same band but magnitude jumps >10%', () => {
    const prev = new Map([['a', ev({ id: 'a', severity: 4, magnitude: 5.0 })]])
    const next = [ev({ id: 'a', severity: 4, magnitude: 5.7 })]
    const res = diffPlanetaryHazards(prev, next, NOW)
    expect(res.notices).toHaveLength(1)
    expect(res.notices[0].reason).toBe('worsening')
  })

  it('does not emit worsening for <=10% magnitude change', () => {
    const prev = new Map([['a', ev({ id: 'a', severity: 4, magnitude: 5.0 })]])
    const next = [ev({ id: 'a', severity: 4, magnitude: 5.5 })]
    const res = diffPlanetaryHazards(prev, next, NOW)
    expect(res.notices).toEqual([])
  })

  it('does not emit worsening when magnitudes missing', () => {
    const prev = new Map([['a', ev({ id: 'a', severity: 3, magnitude: undefined })]])
    const next = [ev({ id: 'a', severity: 3, magnitude: undefined })]
    const res = diffPlanetaryHazards(prev, next, NOW)
    expect(res.notices).toEqual([])
  })
})

describe('rankPlanetaryNotices / mergePlanetaryFeed', () => {
  it('ranks by severity desc then noticedAt desc without mutating', () => {
    const notices: PlanetaryNotice[] = [
      { id: '1', kind: 'earthquake', reason: 'new', severity: 2, lat: 0, lng: 0, title: 'a', noticedAt: 100 },
      { id: '2', kind: 'earthquake', reason: 'new', severity: 5, lat: 0, lng: 0, title: 'b', noticedAt: 50 },
      { id: '3', kind: 'earthquake', reason: 'new', severity: 5, lat: 0, lng: 0, title: 'c', noticedAt: 200 },
    ]
    const ranked = rankPlanetaryNotices(notices)
    expect(ranked.map((n) => n.id)).toEqual(['3', '2', '1'])
    expect(notices.map((n) => n.id)).toEqual(['1', '2', '3']) // not mutated
  })

  it('merges incoming onto front and caps', () => {
    const existing: PlanetaryNotice[] = [
      { id: 'old', kind: 'flood', reason: 'new', severity: 2, lat: 0, lng: 0, title: 'o', noticedAt: 1 },
    ]
    const incoming: PlanetaryNotice[] = [
      { id: 'new', kind: 'flood', reason: 'new', severity: 3, lat: 0, lng: 0, title: 'n', noticedAt: 2 },
    ]
    expect(mergePlanetaryFeed(existing, incoming, 10).map((n) => n.id)).toEqual(['new', 'old'])
    expect(mergePlanetaryFeed(existing, [], 10)).toBe(existing) // identity when nothing incoming
    const capped = mergePlanetaryFeed(
      [{ id: 'a', kind: 'flood', reason: 'new', severity: 1, lat: 0, lng: 0, title: 'a', noticedAt: 1 }],
      [
        { id: 'b', kind: 'flood', reason: 'new', severity: 1, lat: 0, lng: 0, title: 'b', noticedAt: 2 },
        { id: 'c', kind: 'flood', reason: 'new', severity: 1, lat: 0, lng: 0, title: 'c', noticedAt: 3 },
      ],
      2,
    )
    expect(capped.map((n) => n.id)).toEqual(['b', 'c'])
  })
})

describe('distanceKmBetween / filterHazardsNear', () => {
  it('computes haversine distance in km', () => {
    // London to Paris ~343km
    const d = distanceKmBetween(51.5074, -0.1278, 48.8566, 2.3522)
    expect(d).toBeGreaterThan(330)
    expect(d).toBeLessThan(360)
    expect(distanceKmBetween(0, 0, 0, 0)).toBe(0)
  })

  it('filters by radius and sorts by severity desc then distance asc', () => {
    const hazards: PlanetaryHazardEvent[] = [
      ev({ id: 'near-low', lat: 10.1, lng: 20.1, severity: 2 }),
      ev({ id: 'near-high', lat: 10.2, lng: 20.2, severity: 5 }),
      ev({ id: 'far', lat: 50, lng: 80, severity: 5 }),
      ev({ id: 'near-high-farther', lat: 10.5, lng: 20.5, severity: 5 }),
    ]
    const out = filterHazardsNear(hazards, 10, 20, 200)
    expect(out.map((h) => h.id)).toEqual(['near-high', 'near-high-farther', 'near-low'])
    expect(out.every((h) => typeof h.distanceKm === 'number' && h.distanceKm <= 200)).toBe(true)
    expect(out[0].distanceKm).toBeLessThan(out[1].distanceKm!)
  })

  it('returns empty when none within radius', () => {
    expect(filterHazardsNear([ev({ lat: 0, lng: 0 })], 45, 90, 100)).toEqual([])
  })
})
