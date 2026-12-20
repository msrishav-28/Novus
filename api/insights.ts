import { handleInsights } from '../backend/api/insights.js'
import { runVercelHandler } from './_vercel.js'

export async function POST(request: Request): Promise<Response> {
  return runVercelHandler(request, (req) => handleInsights(req, { GEMINI_API_KEY: process.env.GEMINI_API_KEY }), 'insights')
}
