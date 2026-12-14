import { handlePan } from '../backend/api/pan.js'
import { runVercelHandler } from './_vercel.js'

export async function GET(request: Request): Promise<Response> {
  return runVercelHandler(request, (req) => handlePan(req), 'pan')
}

export async function HEAD(request: Request): Promise<Response> {
  return GET(request)
}
