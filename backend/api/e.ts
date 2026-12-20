/**
 * POST /api/e  — the in-app events relay (src/lib/telemetry.ts → here → the `log_events` RPC).
 *
 * Why a relay: the browser sends events with `navigator.sendBeacon` when the tab is hidden, which can only make
 * a same-origin "simple" request (no custom headers, so it cannot carry the Supabase apikey or pass a CORS
 * preflight). This function adds the key server-side (the publishable one: it can only call anon RPCs) and the
 * visitor's country from the edge: Cloudflare's `cf-ipcountry` header.
 *
 * Privacy: the IP address is never read, logged or forwarded; only the two-letter country the edge derives from it.
 * The body is parsed and re-serialised (sid, ctx, events), never forwarded as raw bytes; the database validates
 * every field again against its allow-list.
 *
 * Always answers 204 (fire-and-forget; the browser never retries), except 405 for non-POST and 413 for > 16 KB.
 */
import { isProductionHost, supabaseConfig } from './_lib/env.js'

export const MAX_BODY_BYTES = 16_384

export type BoundedBodyResult =
  | { ok: true; text: string }
  | { ok: false; reason: 'too-large' | 'read-error' }

/**
 * Stream-read a request body as UTF-8 with a hard byte cap before decoding or parsing JSON,
 * preventing multi-MB payload buffering when Content-Length is omitted or spoofed.
 */
export async function readUtf8BodyCapped(
  request: Request,
  maxBytes = MAX_BODY_BYTES,
): Promise<BoundedBodyResult> {
  const clHeader = request.headers.get('content-length')
  if (clHeader !== null) {
    const contentLength = Number(clHeader)
    if (Number.isFinite(contentLength) && contentLength > maxBytes) {
      return { ok: false, reason: 'too-large' }
    }
  }

  const body = request.body
  if (!body) {
    return { ok: true, text: '' }
  }

  const reader = body.getReader()
  const chunks: Uint8Array[] = []
  let totalBytes = 0
  try {
    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      if (!value || value.byteLength === 0) continue
      totalBytes += value.byteLength
      if (totalBytes > maxBytes) {
        await reader.cancel().catch(() => {})
        return { ok: false, reason: 'too-large' }
      }
      chunks.push(value)
    }
  } catch {
    await reader.cancel().catch(() => {})
    return { ok: false, reason: 'read-error' }
  }

  if (totalBytes === 0) return { ok: true, text: '' }
  const combined = new Uint8Array(totalBytes)
  let offset = 0
  for (const chunk of chunks) {
    combined.set(chunk, offset)
    offset += chunk.byteLength
  }
  return { ok: true, text: new TextDecoder('utf-8').decode(combined) }
}

export function relayBody(raw: string, country: string | null): string | null {
  let v: unknown
  try {
    v = JSON.parse(raw)
  } catch {
    return null
  }
  if (!v || typeof v !== 'object' || Array.isArray(v)) return null
  const { sid, ctx, events } = v as Record<string, unknown>
  if (typeof sid !== 'string' || !/^[A-Za-z0-9_-]{16,32}$/.test(sid) || !Array.isArray(events) || !events.length || events.length > 50) return null
  const c: Record<string, unknown> = ctx && typeof ctx === 'object' && !Array.isArray(ctx) ? { ...(ctx as Record<string, unknown>) } : {}
  delete c.country // only the edge's word for it
  const cc = country?.trim().toLowerCase()
  if (cc && /^[a-z]{2}$/.test(cc) && cc !== 'xx') c.country = cc
  return JSON.stringify({ batch: { sid, ctx: c, events } })
}

export async function handleEvents(request: Request): Promise<Response> {
  if (request.method !== 'POST') return new Response(null, { status: 405, headers: { allow: 'POST' } })
  const done = (status = 204) => new Response(null, { status, headers: { 'cache-control': 'no-store' } })
  // Preview versions and the staging copy share the production database: only production writes (the client also
  // sends nothing off the production hosts). One Worker serves every hostname, so it is the request's host that
  // says (PRODUCTION_HOSTS). With that unset (local checks) the relay works as configured.
  if (!isProductionHost(new URL(request.url).hostname)) return done()
  const bodyRead = await readUtf8BodyCapped(request, MAX_BODY_BYTES)
  if (!bodyRead.ok) return done(bodyRead.reason === 'too-large' ? 413 : 204)
  if (!bodyRead.text) return done(204)
  const body = relayBody(bodyRead.text, request.headers.get('cf-ipcountry'))
  const cfg = supabaseConfig()
  if (!body || !cfg) return done()
  try {
    await fetch(`${cfg.url}/rest/v1/rpc/log_events`, {
      method: 'POST',
      headers: { apikey: cfg.key, authorization: `Bearer ${cfg.key}`, 'content-type': 'application/json' },
      body,
      signal: AbortSignal.timeout(4000),
    })
  } catch {
    /* fire-and-forget */
  }
  return done()
}
