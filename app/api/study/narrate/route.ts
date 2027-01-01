import { synthesize } from '@/lib/server/allay-tts'
import { handleStudyNarration } from '@/lib/server/study-handler'

export async function POST(request: Request) {
  return handleStudyNarration(request, synthesize)
}
