/**
 * The two deploy-facing endpoints that must never break a deployment: GET /api/health (what is configured, and
 * nothing that is secret) and GET /api/gee-tiles (an optional Earth Engine overlay, or a clean "not configured").
 */
import { afterEach, describe, expect, it, vi } from 'vitest'
import { GEE_LAYERS, handleGeeTiles } from './gee-tiles.js'
import { HEALTH_VERSION, handleHealth, type HealthEnv, type HealthReport } from './health.js'

const HEALTH_URL = 'https://www.watched.earth/api/health'
const GEE_URL = 'https://www.watched.earth/api/gee-tiles'

/** A credential of each shape the report checks, and none of them may appear in the answer. */
const GEMINI_KEY = 'AIzaSy-DO-NOT-LEAK-THIS-GEMINI-KEY'
const FIRMS_KEY = '0123456789abcdef0123456789abcdef'
const SUPABASE_KEY = 'sb_publishable_DO-NOT-LEAK'
const PRIVATE_KEY = '-----BEGIN PRIVATE KEY-----DO-NOT-LEAK-----END PRIVATE KEY-----'
const GEE_KEY = JSON.stringify({
  type: 'service_account',
  client_email: 'novus@example-project.iam.gserviceaccount.com',
  private_key: PRIVATE_KEY,
})
const SECRETS = [GEMINI_KEY, FIRMS_KEY, SUPABASE_KEY, PRIVATE_KEY, 'example-project.iam.gserviceaccount.com']

afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
})

describe('GET /api/health', () => {
  it('reports what is configured as booleans, and never echoes a credential', async () => {
    const env: HealthEnv = {
      NODE_ENV: 'production',
      OG_MODE: 'dynamic',
      GEO_CRON: '1',
      GEMINI_API_KEY: GEMINI_KEY,
      FIRMS_MAP_KEY: FIRMS_KEY,
      GEE_SERVICE_ACCOUNT_JSON: GEE_KEY,
      SUPABASE_URL: 'https://example.supabase.co',
      SUPABASE_PUBLISHABLE_KEY: SUPABASE_KEY,
      GEO_FRAMES: {},
      GEO_TILES: {},
    }
    const res = await handleHealth(new Request(HEALTH_URL), env)
    const body = await res.text()
    expect(res.status).toBe(200)
    expect(res.headers.get('content-type')).toBe('application/json; charset=utf-8')
    expect(res.headers.get('cache-control')).toBe('no-store')
    expect(res.headers.get('x-content-type-options')).toBe('nosniff')
    for (const secret of SECRETS) expect(body).not.toContain(secret)

    const report = JSON.parse(body) as HealthReport
    expect(report).toMatchObject({
      ok: true,
      version: HEALTH_VERSION,
      runtime: 'node',
      environment: 'production',
      ogMode: 'dynamic',
      geoCronEnabled: true,
      providers: {
        geminiConfigured: true,
        firmsConfigured: true,
        supabaseConfigured: true,
        geeConfigured: true,
        geoKvConfigured: true,
        geoTilesConfigured: true,
      },
    })
    // Booleans, never lengths, prefixes or the values themselves.
    for (const value of Object.values(report.providers)) expect(typeof value).toBe('boolean')
  })

  it('treats unusable credentials as unset (bad FIRMS key, unparseable or incomplete service account, http Supabase)', async () => {
    const env: HealthEnv = {
      FIRMS_MAP_KEY: 'too-short',
      GEE_SERVICE_ACCOUNT_JSON: '{"client_email":',
      SUPABASE_URL: 'http://example.supabase.co',
      SUPABASE_PUBLISHABLE_KEY: SUPABASE_KEY,
    }
    const report = (await (await handleHealth(new Request(HEALTH_URL), env)).json()) as HealthReport
    expect(report.providers).toMatchObject({
      firmsConfigured: false,
      geeConfigured: false,
      supabaseConfigured: false,
      geoKvConfigured: false,
      geoTilesConfigured: false,
    })

    for (const unusable of ['{}', '[]', 'null', JSON.stringify({ client_email: '   ' }), JSON.stringify({ private_key: PRIVATE_KEY })]) {
      const res = await handleHealth(new Request(HEALTH_URL), { GEE_SERVICE_ACCOUNT_JSON: unusable })
      expect(((await res.json()) as HealthReport).providers.geeConfigured, unusable).toBe(false)
    }
  })

  it('guards the method and answers a HEAD without a body', async () => {
    for (const method of ['POST', 'PUT', 'DELETE', 'PATCH']) {
      const res = await handleHealth(new Request(HEALTH_URL, { method }), {})
      expect(res.status, method).toBe(405)
      expect(res.headers.get('allow')).toBe('GET, HEAD')
      expect(res.headers.get('cache-control')).toBe('no-store')
    }
    const head = await handleHealth(new Request(HEALTH_URL, { method: 'HEAD' }), {})
    expect([head.status, await head.text()]).toEqual([200, ''])
    expect(head.headers.get('content-type')).toBe('application/json; charset=utf-8')
  })

  it('says where it runs: Vercel, Cloudflare Workers or plain Node, and each mode\'s card default', async () => {
    const runtimeOf = async (env: HealthEnv) => {
      const report = (await (await handleHealth(new Request(HEALTH_URL), env)).json()) as HealthReport
      return [report.runtime, report.ogMode, report.environment]
    }

    // Vercel sets VERCEL=1 and VERCEL_ENV; cards are dynamic there unless told otherwise.
    expect(await runtimeOf({ VERCEL: '1', VERCEL_ENV: 'preview' })).toEqual(['vercel', 'dynamic', 'preview'])
    expect(await runtimeOf({ VERCEL: '1', OG_MODE: 'static' })).toEqual(['vercel', 'static', 'unknown'])
    // Node (this test) is the third runtime.
    expect(await runtimeOf({ NODE_ENV: 'test' })).toEqual(['node', 'dynamic', 'test'])
    // The Worker names itself in its user agent; with no OG_MODE it is Option B.
    vi.stubGlobal('navigator', { userAgent: 'Cloudflare-Workers' })
    expect(await runtimeOf({ OG_MODE: 'dynamic', NODE_ENV: 'production' })).toEqual(['cloudflare-workers', 'dynamic', 'production'])
    vi.unstubAllGlobals()
    expect(await runtimeOf({})).toEqual(['node', 'dynamic', 'unknown'])

    // Without an env argument it reads process.env, as the Vercel function does.
    vi.stubEnv('VERCEL', '1')
    vi.stubEnv('VERCEL_ENV', 'production')
    const report = (await (await handleHealth(new Request(HEALTH_URL))).json()) as HealthReport
    expect([report.runtime, report.environment]).toEqual(['vercel', 'production'])
  })
})

describe('GET /api/gee-tiles', () => {
  it('answers unconfigured with a clean JSON body when no credential is set, and never caches it', async () => {
    vi.stubEnv('GEE_SERVICE_ACCOUNT_JSON', '')
    const res = await handleGeeTiles(new Request(`${GEE_URL}?layer=fire`), {})
    expect(res.status).toBe(200)
    expect(res.headers.get('content-type')).toBe('application/json; charset=utf-8')
    expect(res.headers.get('cache-control')).toBe('no-store')
    expect(res.headers.get('x-content-type-options')).toBe('nosniff')
    expect(await res.json()).toEqual({ layer: 'fire', tileUrlTemplate: null, configured: false })
  })

  it('survives a credential that is not valid JSON, and one Earth Engine cannot authenticate', async () => {
    const broken = await handleGeeTiles(new Request(GEE_URL), { GEE_SERVICE_ACCOUNT_JSON: '{"client_email":' })
    const brokenBody = await broken.text()
    expect(JSON.parse(brokenBody)).toEqual({ layer: 'temperature', tileUrlTemplate: null, configured: false })

    // Well-formed JSON but no usable key (and, in a deployment without the optional dependency, no module at all).
    const rejected = await handleGeeTiles(new Request(GEE_URL), {
      GEE_SERVICE_ACCOUNT_JSON: JSON.stringify({ client_email: 'unreachable@example.test', private_key: 'not-a-key' }),
    })
    expect(await rejected.json()).toEqual({ layer: 'temperature', tileUrlTemplate: null, configured: false })
    expect(rejected.headers.get('cache-control')).toBe('no-store')

    // Neither answer ever echoes the credential.
    expect(brokenBody).not.toContain('client_email')
  })

  it('accepts every layer, falls back to temperature for an unknown one, guards the method and answers a HEAD', async () => {
    vi.stubEnv('GEE_SERVICE_ACCOUNT_JSON', '')
    for (const layer of [...GEE_LAYERS, 'not-a-layer', '']) {
      const body = (await (await handleGeeTiles(new Request(`${GEE_URL}?layer=${encodeURIComponent(layer)}`), {})).json()) as {
        layer: string
        configured: boolean
      }
      expect(body.layer, layer).toBe((GEE_LAYERS as readonly string[]).includes(layer) ? layer : 'temperature')
      expect(body.configured).toBe(false)
    }
    for (const method of ['POST', 'PUT', 'DELETE']) {
      const res = await handleGeeTiles(new Request(GEE_URL, { method }), {})
      expect(res.status, method).toBe(405)
      expect(res.headers.get('allow')).toBe('GET, HEAD')
    }
    const head = await handleGeeTiles(new Request(GEE_URL, { method: 'HEAD' }), {})
    expect([head.status, await head.text()]).toEqual([200, ''])
  })

  it('does not need a Node process object, so the Worker answers unconfigured instead of throwing', async () => {
    // A Worker has no `process` (the nodejs_compat shim is not guaranteed): take it away for this one call.
    const descriptor = Object.getOwnPropertyDescriptor(globalThis, 'process')
    Object.defineProperty(globalThis, 'process', { value: undefined, configurable: true, writable: true })
    try {
      expect(typeof process).toBe('undefined')
      const res = await handleGeeTiles(new Request(`${GEE_URL}?layer=ozone`), {})
      expect(res.status).toBe(200)
      expect(await res.json()).toEqual({ layer: 'ozone', tileUrlTemplate: null, configured: false })
    } finally {
      if (descriptor) Object.defineProperty(globalThis, 'process', descriptor)
      else delete (globalThis as { process?: unknown }).process
    }
  })
})
