import { handleHealth } from '../backend/api/health.js'
import { runVercelHandler } from './_vercel.js'

export async function GET(request: Request): Promise<Response> {
  return runVercelHandler(request, (req) => handleHealth(req), 'health')
}

export async function HEAD(request: Request): Promise<Response> {
  return GET(request)
}
