import { chatReply, hasOpenAI } from './allay-openai.ts'
import { synthesize } from './allay-tts.ts'
import { mintRealtimeSecret, exchangeRealtimeCall } from './allay-realtime.ts'
import { consumeStudyQuota, rejectStudyRequest, withStudyCookie } from './study-guard.ts'
import { getStudyStore } from './study-store.ts'
import { readStudyCookie, hashStudyValue } from './study-guard.ts'
import { clientKey } from './allay-guard.ts'
import {
  DEMO_BREAK_MESSAGE,
  DEMO_LIMIT_MESSAGE,
  DEMO_REALTIME_MAX_SECONDS,
  STUDY_WAIT_MESSAGE,
  chicagoDay,
  isNoCreditError,
} from '../study.ts'
import { scrubAllayText } from '../allay-help.ts'

const DEMO_HELP_SYSTEM = [
  'You are Allay, the warm female guide for a fictional guest demo of the ALLAYABODE business dashboard.',
  'The business is Cedar & Pine Home Visits. All names and visits are samples.',
  'Answer in plain text, 2 to 4 sentences.',
  'Never read, request, invent, or reveal real account, customer, appointment, team, or Microsoft data.',
  'Do not claim you sent email, SMS, or placed a call.',
].join(' ')

function quotaMessage(reason: 'limit' | 'burst' | 'unavailable') {
  return reason === 'burst' ? STUDY_WAIT_MESSAGE : DEMO_LIMIT_MESSAGE
}

export async function handleDemoHelp(request: Request): Promise<Response> {
  const blocked = rejectStudyRequest(request)
  if (blocked) return blocked
  const body = (await request.json().catch(() => ({}))) as { message?: unknown }
  const message = scrubAllayText(body.message, 800)
  if (message.length < 2) return Response.json({ message: DEMO_LIMIT_MESSAGE, reply: DEMO_LIMIT_MESSAGE }, { status: 400 })

  const quota = await consumeStudyQuota(request, 'chat')
  if (!quota.result.ok) {
    const text = quotaMessage(quota.result.reason)
    return withStudyCookie(Response.json({ reply: text, message: text }, { status: 429 }), quota.cookieValue)
  }

  try {
    if (!hasOpenAI()) {
      return withStudyCookie(Response.json({ reply: DEMO_BREAK_MESSAGE, message: DEMO_BREAK_MESSAGE }, { status: 503 }), quota.cookieValue)
    }
    const reply = scrubAllayText(await chatReply(DEMO_HELP_SYSTEM, message), 700)
    if (!reply) return withStudyCookie(Response.json({ reply: DEMO_LIMIT_MESSAGE, message: DEMO_LIMIT_MESSAGE }, { status: 503 }), quota.cookieValue)
    return withStudyCookie(Response.json({ reply, mode: 'live' }), quota.cookieValue)
  } catch (error) {
    const text = isNoCreditError(error) ? DEMO_BREAK_MESSAGE : DEMO_LIMIT_MESSAGE
    return withStudyCookie(Response.json({ reply: text, message: text }, { status: 503 }), quota.cookieValue)
  }
}

export async function handleDemoTts(request: Request): Promise<Response> {
  const blocked = rejectStudyRequest(request)
  if (blocked) return blocked
  const raw = await request.text()
  if (raw.length > 8_000) return Response.json({ message: DEMO_LIMIT_MESSAGE }, { status: 413 })
  let text = ''
  try {
    const body = JSON.parse(raw) as { text?: unknown }
    text = scrubAllayText(body.text, 700)
  } catch {
    return Response.json({ message: DEMO_LIMIT_MESSAGE }, { status: 400 })
  }
  if (text.length < 2) return Response.json({ message: DEMO_LIMIT_MESSAGE }, { status: 400 })

  const quota = await consumeStudyQuota(request, 'tts')
  if (!quota.result.ok) {
    const message = quotaMessage(quota.result.reason)
    return withStudyCookie(Response.json({ message }, { status: 429 }), quota.cookieValue)
  }

  try {
    if (!hasOpenAI()) return withStudyCookie(Response.json({ message: DEMO_BREAK_MESSAGE }, { status: 503 }), quota.cookieValue)
    const audio = await synthesize(text, 'English')
    return withStudyCookie(new Response(Buffer.from(audio), {
      headers: { 'content-type': 'audio/mpeg', 'cache-control': 'no-store' },
    }), quota.cookieValue)
  } catch (error) {
    const message = isNoCreditError(error) ? DEMO_BREAK_MESSAGE : DEMO_LIMIT_MESSAGE
    return withStudyCookie(Response.json({ message }, { status: 503 }), quota.cookieValue)
  }
}

export async function handleDemoRealtimeSession(request: Request): Promise<Response> {
  const blocked = rejectStudyRequest(request)
  if (blocked) return blocked
  const quota = await consumeStudyQuota(request, 'realtime')
  if (!quota.result.ok) {
    const message = quotaMessage(quota.result.reason)
    return withStudyCookie(Response.json({ message, reason: quota.result.reason }, { status: 429 }), quota.cookieValue)
  }
  try {
    if (!hasOpenAI()) {
      return withStudyCookie(Response.json({ message: DEMO_BREAK_MESSAGE, reason: 'break' }, { status: 503 }), quota.cookieValue)
    }
    const body = (await request.json().catch(() => ({}))) as Record<string, unknown>
    const minted = await mintRealtimeSecret('guest-demo', {
      view: 'guest-demo',
      title: 'Cedar & Pine Home Visits',
      language: body.language,
      region: body.region,
      voice: body.voice,
      voiceOn: body.voiceOn,
      signedIn: false,
    })
    return withStudyCookie(Response.json({
      value: minted.value,
      model: minted.model,
      voice: 'coral',
      maxSeconds: DEMO_REALTIME_MAX_SECONDS,
    }), quota.cookieValue)
  } catch (error) {
    const message = isNoCreditError(error) ? DEMO_BREAK_MESSAGE : DEMO_LIMIT_MESSAGE
    return withStudyCookie(Response.json({ message, reason: 'break' }, { status: 503 }), quota.cookieValue)
  }
}

export async function handleDemoRealtimeCall(request: Request): Promise<Response> {
  const blocked = rejectStudyRequest(request)
  if (blocked) return blocked
  const secret = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() || process.env.OPENAI_API_KEY?.trim() || ''
  const cookieId = readStudyCookie(request.headers.get('cookie'), secret)
  const ipHash = hashStudyValue(clientKey(request), secret)
  if (!secret || !cookieId || !ipHash) {
    return Response.json({ message: DEMO_LIMIT_MESSAGE, reason: 'limit' }, { status: 429 })
  }
  const started = await getStudyStore().realtimeStartedAt?.(cookieId, ipHash, chicagoDay())
  if (!started || Date.now() - started > DEMO_REALTIME_MAX_SECONDS * 1000) {
    return Response.json({ message: DEMO_LIMIT_MESSAGE, reason: 'limit' }, { status: 429 })
  }
  try {
    if (!hasOpenAI()) return Response.json({ message: DEMO_BREAK_MESSAGE, reason: 'break' }, { status: 503 })
    const body = (await request.json().catch(() => ({}))) as Record<string, unknown>
    const sdp = typeof body.sdp === 'string' ? body.sdp : ''
    if (!sdp.includes('v=0') || sdp.length > 24_000) return Response.json({ message: DEMO_LIMIT_MESSAGE }, { status: 400 })
    const answered = await exchangeRealtimeCall('guest-demo', sdp, {
      view: 'guest-demo',
      title: 'Cedar & Pine Home Visits',
      language: body.language,
      region: body.region,
      voice: body.voice,
      voiceOn: body.voiceOn,
      signedIn: false,
    })
    return Response.json({ sdp: answered.sdp, model: answered.model })
  } catch (error) {
    const message = isNoCreditError(error) ? DEMO_BREAK_MESSAGE : DEMO_LIMIT_MESSAGE
    return Response.json({ message, reason: 'break' }, { status: 503 })
  }
}
