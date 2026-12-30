import { currentUser } from '@/lib/access'
import { hasOpenAI } from '@/lib/server/allay-openai'
import { allowPaid, clientKey, rejectCrossSite } from '@/lib/server/allay-guard'
import { mintRealtimeSecret } from '@/lib/server/allay-realtime'

export async function POST(request: Request) {
  try {
    const blocked = rejectCrossSite(request)
    if (blocked) return blocked
    if (!allowPaid(request, 'realtime')) return Response.json({ error: 'slow_down', reason: 'session' }, { status: 429 })
    if (!hasOpenAI()) return Response.json({ error: 'unavailable', reason: 'demo', mode: 'text' }, { status: 503 })
    const { user } = await currentUser()
    const body = (await request.json().catch(() => ({}))) as Record<string, unknown>
    const minted = await mintRealtimeSecret(user?.id || `guest:${clientKey(request)}`, {
      view: user ? body.view : 'signed-out',
      title: user ? body.title : 'ALLAYABODE',
      language: body.language,
      region: body.region,
      voice: body.voice,
      voiceOn: body.voiceOn,
      signedIn: Boolean(user),
    })
    return Response.json({ value: minted.value, model: minted.model, voice: 'coral' })
  } catch (error) {
    console.warn('realtime_session', error instanceof Error ? error.message : 'failed')
    return Response.json({ error: 'unavailable', reason: 'session' }, { status: 502 })
  }
}
