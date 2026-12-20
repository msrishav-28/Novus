import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  assessImpact,
  assessMonitoring,
  buildDeterministicInsight,
  buildEvidenceBundle,
  fetchAiBrief,
  fetchAnalyzeEdge,
  fetchEnvironmentalConditions,
  fetchGeeTileOverlay,
  floodQueryUrl,
  HAZARD_LIMITATIONS,
  OPEN_METEO_FLOOD,
} from './index'
import { fetchHealthStatus } from '@/lib/health'
import {
  backendConfigured,
  listAois,
  listMonitorSnapshots,
  pinAoiWatchlist,
  recordMonitorSnapshot,
} from '@/lib/backend'
import {
  elevatedWatchlistItems,
  formatMonitoringMarkdown,
  formatObservedUtcAndAge,
  MonitoringPanel,
  observabilityStatusMeta,
  parseInsightSegments,
  WatchlistFilterControls,
} from '@/ui/results/MonitoringPanel'
import type { WatchlistAoi } from '@/lib/backend'
import type { Place } from '@/types'

const SUPABASE_URL = 'https://example-ref.supabase.co'
const SUPABASE_KEY = 'sb_publishable_test'

const SAMPLE_PLACE: Place = {
  lat: 43.47,
  lon: -80.54,
  label: 'Waterloo',
  sublabel: 'Ontario, Canada',
  source: 'search',
}

describe('optional edge health and overlay endpoints', () => {
  it('parses analyze report and GEE tile responses', async () => {
    const report = assessMonitoring({ captures: [], geoWatchers: 0 })
    const fetchMock = stubFetch((url) => {
      if (url.startsWith('/api/analyze')) return json({ report })
      if (url.startsWith('/api/gee-tiles')) return json({ layer: 'fire', configured: true, tileUrlTemplate: 'https://tiles/{z}/{x}/{y}' })
      return json({}, 404)
    })
    expect((await fetchAnalyzeEdge(43.47, -80.54))?.report).toEqual(report)
    expect(await fetchGeeTileOverlay('fire')).toEqual({ layer: 'fire', configured: true, tileUrlTemplate: 'https://tiles/{z}/{x}/{y}' })
    expect(fetchMock.mock.calls[0][0]).toContain('lat=43.4700&lon=-80.5400&radius_km=25')
  })

  it('returns null for unavailable or non-JSON edge responses', async () => {
    stubFetch(() => new Response('offline', { status: 503, headers: { 'content-type': 'text/plain' } }))
    await expect(fetchAnalyzeEdge(1, 2)).resolves.toBeNull()
    await expect(fetchGeeTileOverlay('ozone')).resolves.toBeNull()
    await expect(fetchHealthStatus()).resolves.toBeNull()
  })

  it('reads health provider configuration without exposing credentials', async () => {
    stubFetch((url) => {
      expect(url).toBe('/api/health')
      return json({ ok: true, version: '1', runtime: 'node', environment: 'test', ogMode: 'dynamic', geoCronEnabled: false, providers: { geminiConfigured: true, firmsConfigured: false, supabaseConfigured: true, geeConfigured: false, geoKvConfigured: false, geoTilesConfigured: false } })
    })
    expect((await fetchHealthStatus())?.providers).toMatchObject({ geminiConfigured: true, firmsConfigured: false, geeConfigured: false })
  })

  it('rejects malformed /api/analyze report payloads so direct fallbacks still run', async () => {
    const fetchMock = stubFetch((url) => {
      if (url.startsWith('/api/analyze')) return json({ report: { overallScore: 'bad' } })
      if (url.startsWith('/api/firms')) return json({ configured: true, count: 0, hotspots: [] })
      return json({}, 404)
    })
    await expect(fetchAnalyzeEdge(43.47, -80.54)).resolves.toBeNull()
    const env = await fetchEnvironmentalConditions(43.47, -80.54)
    expect(env.report).toBeUndefined()
    expect(env.firms?.count).toBe(0)
    expect(fetchMock.mock.calls.some(([u]) => String(u).startsWith('/api/firms'))).toBe(true)
  })

  it('preserves edge FIRMS hotspots from /api/analyze without empty overwrite', async () => {
    const hotspot = {
      lat: 43.47,
      lon: -80.54,
      brightnessK: 342.5,
      frpMw: 18.2,
      confidence: 'high' as const,
      satellite: 'NOAA-20' as const,
      acqDate: '2026-12-20',
      acqTime: '1300',
      distanceKm: 1.4,
    }
    const report = assessMonitoring({ captures: [], geoWatchers: 0, firmsHotspotsCount: 1 })
    stubFetch((url) => {
      if (url.startsWith('/api/analyze')) return json({ report, firmsConfigured: true, hotspots: [hotspot] })
      return json({}, 404)
    })
    const env = await fetchEnvironmentalConditions(43.47, -80.54)
    expect(env.firms?.configured).toBe(true)
    expect(env.firms?.count).toBe(1)
    expect(env.firms?.hotspots).toEqual([hotspot])
  })
})

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  })

function stubFetch(handler: (url: string, init?: RequestInit) => Response | Promise<Response>) {
  const fn = vi.fn((url: string | URL | Request, init?: RequestInit) => {
    const urlStr = typeof url === 'string' ? url : url instanceof URL ? url.toString() : url.url
    return Promise.resolve(handler(urlStr, init))
  })
  vi.stubGlobal('fetch', fn)
  return fn
}

beforeEach(() => {
  vi.stubEnv('VITE_SUPABASE_URL', SUPABASE_URL)
  vi.stubEnv('VITE_SUPABASE_PUBLISHABLE_KEY', SUPABASE_KEY)
})

afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('fetchEnvironmentalConditions + GloFAS integration', () => {
  it('queries weather, AQI, Copernicus GloFAS flood, and FIRMS in parallel and feeds assessMonitoring', async () => {
    const fetchMock = stubFetch((url) => {
      if (url.includes('api.open-meteo.com/v1/forecast')) {
        expect(url).toContain('forecast_days=0')
        expect(url).toContain('pressure_msl')
        return json({
          elevation: 325,
          current: {
            time: '2026-12-07T12:00',
            temperature_2m: 24.5,
            relative_humidity_2m: 82,
            apparent_temperature: 26,
            precipitation: 4.5,
            surface_pressure: 972,
            pressure_msl: 1009,
            wind_speed_10m: 22,
            wind_direction_10m: 190,
            soil_moisture_0_to_7cm: 0.44,
          },
          daily: {
            precipitation_sum: [
              ...Array.from({ length: 23 }, () => 4),
              12,
              8,
              18,
              22,
              15,
              25,
              30,
            ],
          },
        })
      }
      if (url.includes('air-quality-api.open-meteo.com')) {
        return json({
          current: {
            time: '2026-12-07T12:00',
            us_aqi: 42,
            pm2_5: 9.8,
          },
        })
      }
      if (url.startsWith(OPEN_METEO_FLOOD)) {
        return json({
          daily: {
            time: ['2026-12-05', '2026-12-06', '2026-12-07', '2026-12-08', '2026-12-09'],
            river_discharge: [140, 150, 420, 560, 490],
            river_discharge_median: [110, 110, 110, 110, 110],
          },
        })
      }
      if (url.startsWith('/api/firms')) {
        return json({ configured: true, count: 1, hotspots: [] })
      }
      return json({}, 404)
    })

    const env = await fetchEnvironmentalConditions(SAMPLE_PLACE.lat, SAMPLE_PLACE.lon)
    expect(fetchMock).toHaveBeenCalledTimes(5) // /api/analyze is attempted first, then the four direct sources.
    expect(fetchMock.mock.calls.some(([u]) => String(u) === floodQueryUrl(SAMPLE_PLACE.lat, SAMPLE_PLACE.lon))).toBe(true)

    expect(env.weather?.pressureMslHpa).toBe(1009)
    expect(env.air?.usAqi).toBe(42)
    expect(env.flood).toBeDefined()
    expect(env.flood!.riverDischargeM3s).toBe(420)
    expect(env.flood!.riverDischargeMax3dM3s).toBe(560)
    expect(env.flood!.dischargeAnomalyRatio).toBeGreaterThan(5)

    const report = assessMonitoring({
      weather: env.weather,
      air: env.air,
      flood: env.flood,
      captures: [{ collection: 'sentinel-2-l2a', spot: 'clear', cloudCoverPct: 8 }],
      geoWatchers: 2,
      lat: SAMPLE_PLACE.lat,
      firmsHotspotsCount: env.firms?.configured ? env.firms.count : undefined,
    })
    report.impact = assessImpact(report, 25)
    report.evidenceBundle = buildEvidenceBundle(report, SAMPLE_PLACE.label, SAMPLE_PLACE.lat, SAMPLE_PLACE.lon)

    const floodHazard = report.hazards.find((h) => h.id === 'flood')!
    expect(floodHazard.score).toBeGreaterThanOrEqual(75)
    expect(floodHazard.limitations).toBe(HAZARD_LIMITATIONS.flood)
    expect(report.trustTier).toBe('High')
    expect(report.evidenceBundle.some((e) => e.id === 'E7' && e.source.includes('GloFAS'))).toBe(true)
  })

  it('degrades cleanly when GloFAS/FIRMS fails or upstream omits observedAt and 30d history', async () => {
    stubFetch((url) => {
      if (url.includes('api.open-meteo.com/v1/forecast')) {
        return json({
          current: {
            temperature_2m: 19,
            relative_humidity_2m: 55,
            wind_speed_10m: 14,
            pressure_msl: 1014,
          },
          daily: { precipitation_sum: [0, 0, 2, 0, 0, 0, 0] },
        })
      }
      if (url.startsWith(OPEN_METEO_FLOOD)) return json({ error: true }, 503)
      if (url.startsWith('/api/firms')) return Promise.reject(new TypeError('offline'))
      return json({})
    })

    const env = await fetchEnvironmentalConditions(SAMPLE_PLACE.lat, SAMPLE_PLACE.lon)
    expect(env.weather?.tempC).toBe(19)
    expect(env.weather?.observedAt).toBeUndefined()
    expect(env.weather?.precip7dMm).toBe(2)
    expect(env.weather?.precip30dMm).toBeUndefined()
    expect(env.flood).toBeUndefined()
    expect(env.firms).toBeUndefined()
  })
})

describe('Pinned Watchlist elevated hazard filter', () => {
  it('renders All and Alerts controls and includes only HIGH and EXTREME AOIs in alert results', () => {
    const items = [
      { id: 'low', overallLevel: 'LOW' },
      { id: 'moderate', overallLevel: 'MODERATE' },
      { id: 'high', overallLevel: 'HIGH' },
      { id: 'extreme', overallLevel: 'EXTREME' },
    ].map((item) => ({
      label: item.id,
      lat: 0,
      lon: 0,
      radiusKm: 25,
      overallScore: 50,
      dominantHazard: 'Heat',
      updatedAt: '2026-12-07T12:00:00Z',
      ...item,
    })) as WatchlistAoi[]
    const alerts = elevatedWatchlistItems(items)
    const html = renderToStaticMarkup(createElement(WatchlistFilterControls, {
      filter: 'alerts',
      alertCount: alerts.length,
      onChange: () => undefined,
    }))

    expect(html).toContain('All')
    expect(html).toContain('Alerts (2)')
    expect(html).toContain('aria-pressed="true"')
    expect(alerts.map((item) => item.id)).toEqual(['high', 'extreme'])
  })
})

describe('fetchAiBrief citation verification fallback', () => {
  it('accepts verified Gemini insight and falls back deterministically on unverified citations', async () => {
    const report = assessMonitoring({
      weather: {
        tempC: 31,
        humidityPct: 28,
        windSpeedKmh: 24,
        pressureMslHpa: 1011,
        precip7dMm: 1,
        precip30dMm: 5,
        observedAt: '2026-12-07T12:00',
        source: 'open-meteo',
      },
      captures: [{ collection: 'sentinel-2-l2a', spot: 'clear', cloudCoverPct: 10 }],
      geoWatchers: 1,
    })
    report.impact = assessImpact(report, 25)
    report.evidenceBundle = buildEvidenceBundle(report, 'Waterloo', 43.47, -80.54)

    stubFetch(() =>
      json({
        summary: 'Waterloo shows elevated heat and dry fuel [E1] [E2].',
        citedIds: ['E1', 'E2'],
        source: 'gemini',
        verified: true,
        abstainedOptical: false,
      }),
    )
    const ok = await fetchAiBrief('Waterloo', 43.47, -80.54, report)
    expect(ok.source).toBe('gemini')
    expect(ok.citedIds).toEqual(['E1', 'E2'])

    stubFetch(() =>
      json({
        summary: 'Hallucinated claim [E99].',
        citedIds: ['E99'],
        source: 'gemini',
        verified: true,
        abstainedOptical: false,
      }),
    )
    const fallback = await fetchAiBrief('Waterloo', 43.47, -80.54, report)
    expect(fallback.source).toBe('deterministic')
    expect(fallback.verified).toBe(true)

    stubFetch(() =>
      json({
        summary: 'Mismatched forged citation [E99] with decoy [E1].',
        citedIds: ['E1'],
        source: 'gemini',
        verified: true,
        abstainedOptical: false,
      }),
    )
    const mismatchFallback = await fetchAiBrief('Waterloo', 43.47, -80.54, report)
    expect(mismatchFallback.source).toBe('deterministic')
    expect(mismatchFallback.verified).toBe(true)
  })
})

describe('Watchlist & Monitor Snapshot RPC wrappers (backend.ts)', () => {
  it('fails closed with zero network calls when Supabase env vars are unset', async () => {
    vi.stubEnv('VITE_SUPABASE_URL', '')
    vi.stubEnv('VITE_SUPABASE_PUBLISHABLE_KEY', '')
    vi.spyOn(console, 'info').mockImplementation(() => undefined)
    const fetchMock = stubFetch(() => json([]))

    expect(backendConfigured()).toBe(false)
    await expect(listAois(10)).resolves.toEqual([])
    await expect(
      recordMonitorSnapshot({ aoiId: 'abc123', overallScore: 60, dominantHazard: 'Wildfire', tempC: 35 }),
    ).resolves.toBeNull()
    await expect(listMonitorSnapshots('abc123', 10)).resolves.toEqual([])
    expect(fetchMock).not.toHaveBeenCalled()

    vi.stubGlobal('localStorage', {
      getItem: () =>
        JSON.stringify([
          { id: 'bad1', label: 'Missing coords' },
          { id: 'bad2', label: 'Out of range', lat: 95, lon: 10, radiusKm: 25, overallScore: 40 },
          {
            id: 'ok-1',
            label: 'Waterloo',
            lat: 43.47,
            lon: -80.54,
            radiusKm: 25,
            overallScore: 60,
            overallLevel: 'LOW',
            dominantHazard: 'Wildfire',
            updatedAt: '2026-12-07T12:00:00Z',
          },
        ]),
    })
    const localItems = await listAois(10)
    expect(localItems).toHaveLength(1)
    expect(localItems[0]).toMatchObject({ id: 'ok-1', label: 'Waterloo', overallLevel: 'HIGH' })
  })

  it('calls pin_aoi, list_aois, record_monitor_snapshot, and list_monitor_snapshots with bounded payloads', async () => {
    const fetchMock = stubFetch((url, init) => {
      const body = init?.body ? (JSON.parse(String(init.body)) as Record<string, unknown>) : {}
      if (url.endsWith('/rpc/pin_aoi')) {
        expect(body.p_overall_score).toBe(78)
        expect(body.p_overall_level).toBe('EXTREME')
        return json('a1b2c3d4e5')
      }
      if (url.endsWith('/rpc/list_aois')) {
        expect(body.p_limit).toBe(30)
        return json([
          {
            id: 'a1b2c3d4e5',
            label: 'Waterloo',
            lat: 43.47,
            lon: -80.54,
            radius_km: 25,
            overall_score: 78,
            overall_level: 'EXTREME',
            dominant_hazard: 'Wildfire',
            updated_at: '2026-12-07T12:00:00Z',
          },
          { id: '', label: 'Bad row', lat: 999, lon: 0 },
        ])
      }
      if (url.endsWith('/rpc/record_monitor_snapshot')) {
        expect(body.p_aoi_id).toBe('a1b2c3d4e5')
        expect(body.p_temp_c).toBe(36.4)
        expect(body.p_us_aqi).toBeNull()
        return json(42)
      }
      if (url.endsWith('/rpc/list_monitor_snapshots')) {
        expect(body.p_aoi_id).toBe('a1b2c3d4e5')
        expect(body.p_limit).toBe(48)
        return json([
          {
            id: 42,
            aoi_id: 'a1b2c3d4e5',
            overall_score: 78,
            overall_level: 'EXTREME',
            dominant_hazard: 'Wildfire',
            temp_c: null,
            precip_30d_mm: null,
            us_aqi: null,
            firms_count: 3,
            captured_at: '2026-12-07T12:00:00Z',
          },
        ])
      }
      return json(null, 404)
    })

    const pinned = await pinAoiWatchlist({
      label: 'Waterloo',
      lat: 43.472,
      lon: -80.544,
      radiusKm: 25,
      overallScore: 78,
      overallLevel: 'LOW',
      dominantHazard: 'Wildfire',
    })
    expect(pinned[0]?.id).toBe('a1b2c3d4e5')
    expect(pinned[0]?.overallLevel).toBe('EXTREME')

    const aois = await listAois(99)
    expect(aois).toHaveLength(1)
    expect(aois[0]).toMatchObject({ id: 'a1b2c3d4e5', label: 'Waterloo', overallScore: 78, overallLevel: 'EXTREME' })

    const snapId = await recordMonitorSnapshot({
      aoiId: 'a1b2c3d4e5',
      overallScore: 78,
      dominantHazard: 'Wildfire',
      tempC: 36.42,
      usAqi: 9999,
      firmsCount: 3,
    })
    expect(snapId).toBe(42)

    const snaps = await listMonitorSnapshots('a1b2c3d4e5', 100)
    expect(snaps).toHaveLength(1)
    expect(snaps[0].tempC).toBeUndefined()
    expect(snaps[0].precip30dMm).toBeUndefined()
    expect(snaps[0].usAqi).toBeUndefined()
    expect(snaps[0].firmsCount).toBe(3)
    expect(fetchMock).toHaveBeenCalledTimes(4)
  })
})

describe('MonitoringPanel helpers, honesty invariants, and accessible markup', () => {
  it('never claims Clear optical when 0 optical scenes exist and flags SAR Priority / Cloud-blind honestly', () => {
    const noOptical = assessMonitoring({ captures: [], geoWatchers: 1 })
    expect(observabilityStatusMeta(noOptical).label).not.toContain('Clear optical')
    expect(observabilityStatusMeta(noOptical).tone).toBe('warn')

    const sarOnly = assessMonitoring({
      captures: [{ collection: 'sentinel-1-rtc' }],
      geoWatchers: 1,
    })
    expect(observabilityStatusMeta(sarOnly).label).toContain('Sentinel-1 SAR Priority')
    expect(observabilityStatusMeta(sarOnly).tone).toBe('sar')

    const cloudBlind = assessMonitoring({
      captures: [{ collection: 'sentinel-2-l2a', spot: 'cloud', cloudCoverPct: 85 }],
      geoWatchers: 1,
    })
    expect(observabilityStatusMeta(cloudBlind).bannerTitle).toBe('Cloud-blind · Optical Abstained (>40% cloud)')
  })

  it('formats naive GMT timestamps as UTC with age and parses inline [Ex] citations', () => {
    const refNow = Date.parse('2026-12-07T14:30:00Z')
    expect(formatObservedUtcAndAge('2026-12-07T12:00', refNow)).toBe('2026-12-07 12:00 UTC (3h ago)')
    expect(formatObservedUtcAndAge(undefined, refNow)).toBe('— · unavailable')
    expect(formatObservedUtcAndAge(`unparseable-${'x'.repeat(50)}`, refNow).length).toBeLessThanOrEqual(32)

    const segs = parseInsightSegments('Risk is HIGH [E1]. GloFAS surged [E7].')
    expect(segs).toEqual([
      { kind: 'text', text: 'Risk is HIGH ' },
      { kind: 'cite', id: 'E1', raw: '[E1]' },
      { kind: 'text', text: '. GloFAS surged ' },
      { kind: 'cite', id: 'E7', raw: '[E7]' },
      { kind: 'text', text: '.' },
    ])
  })

  it('renders trust strip, SAR/cloud banner, clickable [Ex] citations, limitations, GloFAS, table view, and markdown export', () => {
    const report = assessMonitoring({
      lat: SAMPLE_PLACE.lat,
      weather: {
        tempC: 27.2,
        humidityPct: 86,
        windSpeedKmh: 28,
        pressureMslHpa: 1004,
        precip7dMm: 120,
        precip30dMm: 260,
        soilMoisture: 0.48,
        elevationM: 45,
        observedAt: '2026-12-07T12:00',
        source: 'open-meteo',
      },
      air: { usAqi: 58, category: 'Moderate', observedAt: '2026-12-07T12:00', source: 'open-meteo-aqi' },
      flood: {
        riverDischargeM3s: 340,
        riverDischargeMax3dM3s: 495,
        riverDischargeMedianM3s: 115,
        dischargeAnomalyRatio: 4.3,
        observedAt: '2026-12-07',
        source: 'open-meteo-glofas',
      },
      captures: [
        { collection: 'sentinel-2-l2a', spot: 'cloud', cloudCoverPct: 88 },
        { collection: 'sentinel-1-rtc' },
      ],
      geoWatchers: 2,
      firmsHotspotsCount: 2,
    })
    report.impact = assessImpact(report, 25)
    report.evidenceBundle = buildEvidenceBundle(report, SAMPLE_PLACE.label, SAMPLE_PLACE.lat, SAMPLE_PLACE.lon)
    const insight = buildDeterministicInsight(SAMPLE_PLACE.label, report, report.evidenceBundle)

    const cardsHtml = renderToStaticMarkup(
      createElement(MonitoringPanel, {
        monitoring: report,
        place: SAMPLE_PLACE,
        initialCiteId: 'E7',
      }),
    )
    expect(cardsHtml).toContain('aria-live="polite"')
    expect(cardsHtml).toContain('Sentinel-1 SAR Priority')
    expect(cardsHtml).toContain('Trust: <b>Moderate</b>')
    expect(cardsHtml).toContain('2026-12-07 12:00 UTC')
    expect(cardsHtml).toContain('Verify citation E7')
    expect(cardsHtml).toContain('Evidence Inspector')
    expect(cardsHtml).toContain('Open-Meteo Copernicus GloFAS')
    expect(cardsHtml).toContain('340.0')
    expect(cardsHtml).toContain('m³/s')
    expect(cardsHtml).toContain(HAZARD_LIMITATIONS.wildfire)
    expect(cardsHtml.replaceAll('&amp;', '&')).toContain(HAZARD_LIMITATIONS.flood)
    expect(cardsHtml).toContain('Export Brief (.md)')
    expect(cardsHtml).toContain('Watchlist')
    expect(cardsHtml).toContain('aria-controls=')

    const closedHtml = renderToStaticMarkup(
      createElement(MonitoringPanel, {
        monitoring: report,
        place: SAMPLE_PLACE,
      }),
    )
    expect(closedHtml).not.toContain('aria-controls=')

    const tableHtml = renderToStaticMarkup(
      createElement(MonitoringPanel, {
        monitoring: report,
        place: SAMPLE_PLACE,
        initialViewMode: 'table',
      }),
    )
    expect(tableHtml).toContain('tabindex="0"')
    expect(tableHtml).toContain('<table')
    expect(tableHtml).toContain('<th scope="col">Metric / Hazard</th>')
    expect(tableHtml).toContain('GloFAS River Discharge')

    const pipedReport = {
      ...report,
      hazards: report.hazards.map((h, i) => (i === 0 ? { ...h, driver: '27°C | dry\nwind' } : h)),
    }
    const md = formatMonitoringMarkdown(SAMPLE_PLACE, pipedReport, report.impact, report.evidenceBundle, insight)
    expect(md).toContain('# Novus Environmental Brief — Waterloo')
    expect(md).toContain('Open-Meteo Copernicus GloFAS')
    expect(md).toContain(HAZARD_LIMITATIONS.flood)
    expect(md).toContain('27°C \\| dry wind')
    expect(md).toContain('[E7]')
  })

  it('renders offline/unavailable and partial weather reports safely without NaN', () => {
    const offline = assessMonitoring({ captures: [], geoWatchers: 0 })
    const offlineHtml = renderToStaticMarkup(createElement(MonitoringPanel, { monitoring: offline, place: SAMPLE_PLACE }))
    expect(offlineHtml).toContain('Trust: <b>Limited</b>')
    expect(offlineHtml).toContain('Weather telemetry unavailable')
    expect(offlineHtml).not.toContain('NaN')

    const partial = assessMonitoring({
      weather: { tempC: 22, source: 'open-meteo' },
      captures: [{ collection: 'sentinel-2-l2a', spot: 'cloud', cloudCoverPct: 92 }],
      geoWatchers: 1,
    })
    const partialHtml = renderToStaticMarkup(createElement(MonitoringPanel, { monitoring: partial, place: SAMPLE_PLACE }))
    expect(partialHtml).toContain('Cloud-blind · Optical Abstained (&gt;40% cloud)')
    expect(partialHtml).toContain('Obs: <b>— · unavailable</b>')
    expect(partialHtml).toContain('RH <b>—</b>')
    expect(partialHtml).toContain('7d Rain <b>—</b>')
    expect(partialHtml).toContain('30d Rain <b>—</b>')
    expect(partialHtml).not.toContain('NaN')
  })
})
