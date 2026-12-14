import { handleOg } from '../backend/api/og.js'
import { runVercelHandler } from './_vercel.js'

export async function GET(request: Request): Promise<Response> {
  return runVercelHandler(request, (req) => handleOg(req, { OG_MODE: process.env.OG_MODE }), 'og')
}

export async function HEAD(request: Request): Promise<Response> {
  return GET(request)
}
