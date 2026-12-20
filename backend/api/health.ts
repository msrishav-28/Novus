/**
 * GET /api/health — what this deployment has configured, as booleans.
 *
 * A deploy check needs to tell a misconfigured copy from a broken one: which optional providers are wired up
 * (Gemini briefs, NASA FIRMS hotspots, Supabase, Earth Engine tiles) and which mode this copy runs in (static or
 * dynamic cards, the Meteosat cron). It calls nothing upstream, so a healthy answer says "configured", not
 * "reachable", and it never echoes a credential: each one appears only as `true` or `false`.
 *
 *   200  application/json · no-store (a deploy's answer must never be cached)
 *   405  anything but GET or HEAD
 */
export type HealthEnv = {
  /** Set by Vercel on every function ("1"), so the handler can say where it runs. */
  VERCEL?: string
  /** 'production' | 'preview' | 'development' on Vercel; NODE_ENV elsewhere. */
  VERCEL_ENV?: string
  NODE_ENV?: string
  /** 'static' keeps CPU under a millisecond for Cloudflare Free (Option B); 'dynamic' renders live cards (Option A). */
  OG_MODE?: string
  /** '1' turns on the Worker's once-a-minute Meteosat frame fill (Option A). */
  GEO_CRON?: string
  GEMINI_API_KEY?: string
  FIRMS_MAP_KEY?: string
  GEE_SERVICE_ACCOUNT_JSON?: string
  SUPABASE_URL?: string
  VITE_SUPABASE_URL?: string
  SUPABASE_PUBLISHABLE_KEY?: string
  VITE_SUPABASE_PUBLISHABLE_KEY?: string
  /** The Worker's KV namespace for Meteosat frame metadata (a binding, not a string). */
  GEO_FRAMES?: unknown
  /** The Worker's R2 bucket for Meteosat frame tiles (a binding, not a string). */
  GEO_TILES?: unknown
}

export type HealthRuntime = 'vercel' | 'cloudflare-workers' | 'node'

export interface HealthReport {
  ok: true
  version: string
  runtime: HealthRuntime
  environment: string
  ogMode: 'dynamic' | 'static'
  geoCronEnabled: boolean
  providers: {
    geminiConfigured: boolean
    firmsConfigured: boolean
    supabaseConfigured: boolean
    geeConfigured: boolean
    geoKvConfigured: boolean
    geoTilesConfigured: boolean
  }
}

/** package.json's `version`; bump both together. */
export const HEALTH_VERSION = '1.0.0'

/** NASA FIRMS hands out 16–64 character alphanumeric MAP keys (api/firms.ts treats anything else as unset). */
const FIRMS_KEY_RE = /^[A-Za-z0-9]{16,64}$/

/** A set, non-empty string; whitespace alone counts as unset, as it does in every other handler. */
function text(source: Record<string, unknown>, name: string): string | undefined {
  const raw = source[name]
  return typeof raw === 'string' && raw.trim() ? raw.trim() : undefined
}

/** A set value of any kind: a Worker binding, or a plain variable. */
function bound(source: Record<string, unknown>, name: string): boolean {
  const raw = source[name]
  return raw !== undefined && raw !== null && raw !== ''
}

/** The Node/Vercel environment. A Worker may have no `process` at all, in which case there is nothing to read. */
function processEnv(): Record<string, unknown> {
  return typeof process === 'undefined' ? {} : (process.env as Record<string, unknown>)
}

function runtimeOf(source: Record<string, unknown>): HealthRuntime {
  if (text(source, 'VERCEL')) return 'vercel'
  // The Worker names itself in its user agent; Node 24 has a navigator of its own, so this has to be exact.
  if (typeof navigator !== 'undefined' && navigator.userAgent === 'Cloudflare-Workers') return 'cloudflare-workers'
  return 'node'
}

/**
 * Cards are dynamic unless told otherwise on Vercel; the Worker's router (backend/worker/index.ts) defaults to
 * static, so an unset OG_MODE there means Option B.
 */
function ogModeOf(source: Record<string, unknown>, runtime: HealthRuntime): 'dynamic' | 'static' {
  const mode = text(source, 'OG_MODE')?.toLowerCase()
  if (mode === 'static' || mode === 'dynamic') return mode
  return runtime === 'cloudflare-workers' ? 'static' : 'dynamic'
}

/** Whether a service-account credential is present AND usable: Earth Engine needs a parseable key, not just a string. */
function serviceAccountConfigured(rawJson: string | undefined): boolean {
  if (!rawJson) return false
  try {
    const parsed: unknown = JSON.parse(rawJson)
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return false
    const { client_email } = parsed as { client_email?: unknown }
    return typeof client_email === 'string' && client_email.trim() !== ''
  } catch {
    return false
  }
}

export async function handleHealth(request: Request, env?: HealthEnv): Promise<Response> {
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    return new Response(JSON.stringify({ error: 'Method not allowed' }), {
      status: 405,
      headers: {
        'content-type': 'application/json; charset=utf-8',
        'cache-control': 'no-store',
        allow: 'GET, HEAD',
      },
    })
  }

  const source = (env ?? processEnv()) as Record<string, unknown>
  const runtime = runtimeOf(source)

  // Supabase is configured only as a pair: the same https URL and publishable key every handler needs.
  const supabaseUrl = text(source, 'SUPABASE_URL') ?? text(source, 'VITE_SUPABASE_URL')
  const supabaseKey = text(source, 'SUPABASE_PUBLISHABLE_KEY') ?? text(source, 'VITE_SUPABASE_PUBLISHABLE_KEY')

  const report: HealthReport = {
    ok: true,
    version: HEALTH_VERSION,
    runtime,
    environment: text(source, 'VERCEL_ENV') ?? text(source, 'NODE_ENV') ?? 'unknown',
    ogMode: ogModeOf(source, runtime),
    geoCronEnabled: text(source, 'GEO_CRON') === '1',
    providers: {
      geminiConfigured: Boolean(text(source, 'GEMINI_API_KEY')),
      firmsConfigured: FIRMS_KEY_RE.test(text(source, 'FIRMS_MAP_KEY') ?? ''),
      supabaseConfigured: Boolean(supabaseUrl && /^https:\/\//.test(supabaseUrl) && supabaseKey),
      geeConfigured: serviceAccountConfigured(text(source, 'GEE_SERVICE_ACCOUNT_JSON')),
      geoKvConfigured: bound(source, 'GEO_FRAMES'),
      geoTilesConfigured: bound(source, 'GEO_TILES'),
    },
  }

  return new Response(request.method === 'HEAD' ? null : JSON.stringify(report), {
    status: 200,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
      'x-content-type-options': 'nosniff',
    },
  })
}
