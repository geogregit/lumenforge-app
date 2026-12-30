import { currentUser } from '@/lib/access'
import { hasOpenAI } from '@/lib/server/allay-openai'
import { exchangeRealtimeCall } from '@/lib/server/allay-realtime'

export async function POST(request: Request) {
  try {
    const { user } = await currentUser()
    if (!user) return Response.json({ error: 'sign_in', reason: 'auth' }, { status: 401 })
    if (!hasOpenAI()) return Response.json({ mode: 'demo' })
    const body = (await request.json().catch(() => ({}))) as Record<string, unknown>
    const sdp = typeof body.sdp === 'string' ? body.sdp : ''
    if (!sdp.includes('v=0') || sdp.length > 24_000) return Response.json({ error: 'bad_sdp', reason: 'session' }, { status: 400 })
    const answered = await exchangeRealtimeCall(user.id, sdp, {
      view: body.view,
      title: body.title,
      language: body.language,
      region: body.region,
      voice: body.voice,
      voiceOn: body.voiceOn,
    })
    return Response.json({ sdp: answered.sdp, model: answered.model })
  } catch (error) {
    console.warn('realtime_call', error instanceof Error ? error.message : 'failed')
    return Response.json({ error: 'unavailable', reason: 'session' }, { status: 502 })
  }
}
