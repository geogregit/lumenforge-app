import { handleDemoHelp } from '@/lib/server/demo-handler'

export async function POST(request: Request) {
  return handleDemoHelp(request)
}
