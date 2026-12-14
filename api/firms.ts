import { handleFirms } from '../backend/api/firms.js'
import { runVercelHandler } from './_vercel.js'

export async function GET(request: Request): Promise<Response> {
  return runVercelHandler(request, (req) => handleFirms(req, { FIRMS_MAP_KEY: process.env.FIRMS_MAP_KEY }), 'firms')
}

export async function HEAD(request: Request): Promise<Response> {
  return GET(request)
}
