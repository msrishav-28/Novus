import { handleGeoFrames } from '../backend/api/geo-frames.js'
import { runVercelHandler } from './_vercel.js'

export async function GET(request: Request): Promise<Response> {
  return runVercelHandler(request, (req) => handleGeoFrames(req, null), 'geo-frames')
}

export async function HEAD(request: Request): Promise<Response> {
  return GET(request)
}
