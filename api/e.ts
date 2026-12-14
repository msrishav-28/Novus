import { handleEvents } from '../backend/api/e.js'
import { runVercelHandler } from './_vercel.js'

export async function POST(request: Request): Promise<Response> {
  return runVercelHandler(request, (req) => handleEvents(req), 'e')
}
