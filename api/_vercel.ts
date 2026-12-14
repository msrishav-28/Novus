import { isProductionHost } from '../backend/api/_lib/env.js'
import { SECURITY_HEADERS, browserCacheControl, edgeCacheable } from '../backend/worker/router.js'

/**
 * Wraps a Web-standard Novus backend handler for Vercel Serverless Functions:
 * applies security headers, `noindex` on non-production/preview hosts,
 * Vercel CDN-Cache-Control for edge-cacheable responses, clean HEAD stripping,
 * and structured error logging.
 */
export async function runVercelHandler(
  request: Request,
  handler: (req: Request) => Promise<Response>,
  label: string,
): Promise<Response> {
  const isHead = request.method === 'HEAD'
  const effectiveReq = isHead ? new Request(request.url, { method: 'GET', headers: request.headers }) : request
  try {
    const res = await handler(effectiveReq)
    const out = new Response(isHead ? null : res.body, res)
    const rawCc = res.headers.get('cache-control')
    if (edgeCacheable(res) && rawCc) {
      out.headers.set('CDN-Cache-Control', rawCc)
    }
    out.headers.set('Cache-Control', browserCacheControl(rawCc))
    for (const [k, v] of Object.entries(SECURITY_HEADERS)) {
      if (!out.headers.has(k)) out.headers.set(k, v)
    }
    const hostname = new URL(request.url).hostname
    if (!isProductionHost(hostname)) {
      out.headers.set('X-Robots-Tag', 'noindex')
    }
    return out
  } catch (err) {
    console.error(`[vercel:${label}] unhandled error`, err)
    return new Response(JSON.stringify({ error: 'Internal server error' }), {
      status: 500,
      headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
    })
  }
}
