import { currentUser } from '@/lib/access'
import { hasOpenAI } from '@/lib/server/allay-openai'
import { allowPaid, clientKey, rejectCrossSite } from '@/lib/server/allay-guard'
import { exchangeRealtimeCall } from '@/lib/server/allay-realtime'

export async function POST(request: Request) {
  try {
    const blocked = rejectCrossSite(request)
    if (blocked) return blocked
    if (!allowPaid(request, 'realtime')) return Response.json({ error: 'slow_down', reason: 'session' }, { status: 429 })
    if (!hasOpenAI()) return Response.json({ mode: 'demo' })
    const { user } = await currentUser()
    const body = (await request.json().catch(() => ({}))) as Record<string, unknown>
    const sdp = typeof body.sdp === 'string' ? body.sdp : ''
    if (!sdp.includes('v=0') || sdp.length > 24_000) return Response.json({ error: 'bad_sdp', reason: 'session' }, { status: 400 })
    const answered = await exchangeRealtimeCall(user?.id || `guest:${clientKey(request)}`, sdp, {
      view: user ? body.view : 'signed-out',
      title: user ? body.title : 'ALLAYABODE',
      language: body.language,
      region: body.region,
      voice: body.voice,
      voiceOn: body.voiceOn,
      signedIn: Boolean(user),
    })
    return Response.json({ sdp: answered.sdp, model: answered.model })
  } catch (error) {
    console.warn('realtime_call', error instanceof Error ? error.message : 'failed')
    return Response.json({ error: 'unavailable', reason: 'session' }, { status: 502 })
  }
}
