import { currentUser } from '@/lib/access'
import { synthesize } from '@/lib/server/allay-openai'
import { handleTtsRequest } from '@/lib/server/tts-handler'

export async function POST(request: Request) {
  const { user } = await currentUser()
  return handleTtsRequest(request, {
    signedIn: Boolean(user),
    synthesize,
  })
}
