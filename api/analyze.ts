import { handleAnalyze } from '../backend/api/analyze.js'
import { runVercelHandler } from './_vercel.js'

export async function GET(request: Request): Promise<Response> {
  return runVercelHandler(request, (req) => handleAnalyze(req, { FIRMS_MAP_KEY: process.env.FIRMS_MAP_KEY }), 'analyze')
}

export async function HEAD(request: Request): Promise<Response> {
  return GET(request)
}
