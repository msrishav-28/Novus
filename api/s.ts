import { handleSharePage } from '../backend/api/s.js'
import { runVercelHandler } from './_vercel.js'

export async function GET(request: Request): Promise<Response> {
  return runVercelHandler(request, (req) => handleSharePage(req), 's')
}

export async function HEAD(request: Request): Promise<Response> {
  return GET(request)
}
