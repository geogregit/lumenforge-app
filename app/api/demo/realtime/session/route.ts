import { handleDemoRealtimeSession } from '@/lib/server/demo-handler'

export async function POST(request: Request) {
  return handleDemoRealtimeSession(request)
}
