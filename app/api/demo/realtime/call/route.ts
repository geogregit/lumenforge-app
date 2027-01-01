import { handleDemoRealtimeCall } from '@/lib/server/demo-handler'

export async function POST(request: Request) {
  return handleDemoRealtimeCall(request)
}
