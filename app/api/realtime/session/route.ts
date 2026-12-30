import { currentUser } from '@/lib/access'
import { hasOpenAI } from '@/lib/server/allay-openai'
import { mintRealtimeSecret } from '@/lib/server/allay-realtime'

export async function POST(request: Request) {
  try {
    const { user } = await currentUser()
    if (!user) return Response.json({ error: 'sign_in', reason: 'auth' }, { status: 401 })
    if (!hasOpenAI()) return Response.json({ error: 'unavailable', reason: 'demo', mode: 'text' }, { status: 503 })
    const body = (await request.json().catch(() => ({}))) as Record<string, unknown>
    const minted = await mintRealtimeSecret(user.id, {
      view: body.view,
      title: body.title,
      language: body.language,
      region: body.region,
      voice: body.voice,
      voiceOn: body.voiceOn,
    })
    return Response.json({ value: minted.value, model: minted.model, voice: 'coral' })
  } catch (error) {
    console.warn('realtime_session', error instanceof Error ? error.message : 'failed')
    return Response.json({ error: 'unavailable', reason: 'session' }, { status: 502 })
  }
}
