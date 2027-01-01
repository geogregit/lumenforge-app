import { handleDemoTts } from '@/lib/server/demo-handler'

export async function POST(request: Request) {
  return handleDemoTts(request)
}
