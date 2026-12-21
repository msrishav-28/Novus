import { readFileSync, statSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { buildMonitorSpec } from '@shared/card/cardSpec.js'
import { defaultCard } from './_lib/card.js'
import { textOf } from './_lib/h.js'
import { monitorDescription, monitorFromParams, monitorTitle } from './_lib/share.js'
import { handleOg } from './og.ts'
import { handleSharePage } from './s.ts'

describe('Novus Monitor share card & Option B/A toggle', () => {
  const QUERY = 'q=43.47,-80.54&n=Waterloo&kind=monitor&mr=58&ml=HIGH&md=Wildfire&mt=34.2&mp=14&ma=118&mi=6&mb=34.2%C2%B0C+%C2%B7+18%25+RH'

  it('builds a monitor card spec with Risk score, Surface air, and 30d rain readouts', () => {
    const spec = buildMonitorSpec({
      placeLabel: 'Waterloo',
      lat: 43.47,
      lon: -80.54,
      riskScore: 58,
      riskLevel: 'HIGH',
      dominantLabel: 'Wildfire',
      tempC: 34.2,
      precip30dMm: 14,
      usAqi: 118,
      imagesCount: 6,
      brief: '34.2°C · 18% RH · Dominant signal: Wildfire HIGH',
      windowEnd: 1793550074000,
      timeZone: 'America/Toronto',
      host: 'monitor.example',
    })
    expect(spec.readouts.map((r) => r.label)).toEqual(['Risk score', 'Surface air', '30d rain'])
    expect(spec.readouts[0]).toEqual({ label: 'Risk score', value: '58', unit: '/100' })
    expect(spec.footLeft).toBe('Novus · Live AOI Watch')
  })

  it('parses monitor link params and renders share page metadata cleanly', async () => {
    const q = new URLSearchParams(QUERY)
    const parsed = monitorFromParams(q)!
    expect(parsed).not.toBeNull()
    expect(monitorTitle(parsed)).toBe('Wildfire watch (HIGH) · Waterloo — Novus')
    expect(monitorDescription(parsed)).toBe('34.2°C · 18% RH')

    const res = await handleSharePage(new Request(`https://example.com/api/s?${QUERY}`))
    expect(res.status).toBe(200)
    const html = await res.text()
    expect(html).toContain('Wildfire watch (HIGH) · Waterloo')
    expect(html).toContain('kind=monitor')
  })

  it('serves lightweight fallback in Option B (OG_MODE=static) and renders dynamic JPEG in Option A', async () => {
    const req = new Request(`https://example.com/api/og?${QUERY}`)
    const staticRes = await handleOg(req, { OG_MODE: 'static' })
    expect(staticRes.status).toBe(302)
    expect(staticRes.headers.get('location')).toBe('https://example.com/og-default.png')

    const dynRes = await handleOg(req, { OG_MODE: 'dynamic' })
    expect(dynRes.status).toBe(200)
    expect(dynRes.headers.get('content-type')).toBe('image/jpeg')
    const bytes = new Uint8Array(await dynRes.arrayBuffer())
    expect(bytes[0]).toBe(0xff)
    expect(bytes[1]).toBe(0xd8)
  })

  it('includes orbital + hazard readouts on the default card and keeps og-default.png under 250 KB', () => {
    const txt = textOf(defaultCard({ host: 'novus.earth' }))
    expect(txt).toContain('ORBITAL · HAZARD INTEL')
    expect(txt).toContain('Satellite imagery, passes & live hazard telemetry.')
    expect(txt).toContain('IMAGERY')
    expect(txt).toContain('400+ sats')
    expect(txt).toContain('0–100 risk')
    const size = statSync('frontend/public/og-default.png').size
    expect(size).toBeGreaterThan(10_000)
    expect(size).toBeLessThan(250_000)
    expect(readFileSync('frontend/public/og-default.png').subarray(0, 4)).toEqual(Buffer.from([0x89, 0x50, 0x4e, 0x47]))
  })
})
