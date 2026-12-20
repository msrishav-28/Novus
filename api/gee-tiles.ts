import { handleGeeTiles } from '../backend/api/gee-tiles.js'
import { runVercelHandler } from './_vercel.js'

export async function GET(request: Request): Promise<Response> {
  return runVercelHandler(
    request,
    (req) => handleGeeTiles(req, { GEE_SERVICE_ACCOUNT_JSON: process.env.GEE_SERVICE_ACCOUNT_JSON }),
    'gee-tiles',
  )
}

export async function HEAD(request: Request): Promise<Response> {
  return GET(request)
}
