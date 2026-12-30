import { synthesize } from '@/lib/server/allay-openai'
import { allowPaid, rejectCrossSite } from '@/lib/server/allay-guard'
import { handleTtsRequest } from '@/lib/server/tts-handler'

export async function POST(request: Request) {
  const blocked = rejectCrossSite(request)
  if (blocked) return blocked
  if (!allowPaid(request, 'tts')) return Response.json({ error: 'slow_down' }, { status: 429 })
  return handleTtsRequest(request, { synthesize })
}
