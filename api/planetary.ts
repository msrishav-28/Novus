import { handlePlanetary } from '../backend/api/planetary.js'
import { runVercelHandler } from './_vercel.js'

export async function GET(request: Request): Promise<Response> {
  return runVercelHandler(request, handlePlanetary, 'planetary')
}

export async function HEAD(request: Request): Promise<Response> {
  return GET(request)
}
