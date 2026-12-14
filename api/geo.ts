import { handleGeo } from '../backend/api/geo.js'
import { runVercelHandler } from './_vercel.js'

export async function GET(request: Request): Promise<Response> {
  return runVercelHandler(request, (req) => handleGeo(req, null), 'geo')
}

export async function HEAD(request: Request): Promise<Response> {
  return GET(request)
}
