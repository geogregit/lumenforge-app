import { createHash } from 'node:crypto'
import { storeKnowledgeText } from '@/lib/app-store'
import { REALTIME_MODEL, REALTIME_TRANSCRIPTION_MODEL, REALTIME_TURN_DETECTION, REALTIME_VOICE } from '@/lib/allayVoice'
import { realtimeInstructions, realtimeVoice } from '@/src/allay/conversation'

const REALTIME_MODELS = [REALTIME_MODEL, 'gpt-realtime-2.1', 'gpt-realtime-1.5'] as const

export function realtimeSafetyId(sub: string): string {
  return createHash('sha256').update(`allayabode:${sub}`).digest('hex').slice(0, 64)
}

export type RealtimeSessionInput = {
  view: unknown
  title: unknown
  language: unknown
  region: unknown
  voice: unknown
  voiceOn: unknown
  signedIn?: unknown
}

function clean(value: unknown, max: number): string {
  return String(value ?? '')
    .replace(/\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, max)
}

export function dashboardInstructions(input: RealtimeSessionInput): string {
  if (input.signedIn === false) {
    return [
      'You are Allay, George\'s warm, concise female AI assistant for the ALLAYABODE business app.',
      'The visitor is signed out. Answer general questions about what the app does.',
      storeKnowledgeText(),
      'Never read, request, invent, or reveal account, workspace, client, schedule, or other private data.',
      'Speak naturally and conversationally in short spoken replies.',
      `Speak in ${clean(input.language, 40) || 'English'}.`,
      'Do not ask for or repeat personal details, emails, phone numbers, or links.',
      'If the user says goodbye, that\'s all, or close, say a brief goodbye.',
    ].join(' ')
  }
  return `${realtimeInstructions({
    view: clean(input.view, 40) || 'dashboard',
    title: clean(input.title, 80),
    language: clean(input.language, 40) || 'English',
    region: clean(input.region, 40) || 'United States',
  })} ${storeKnowledgeText()}`
}

export function realtimeSessionConfig(input: RealtimeSessionInput, model: string = REALTIME_MODEL) {
  const voice = realtimeVoice(typeof input.voice === 'string' ? input.voice : REALTIME_VOICE)
  const voiceOn = input.voiceOn !== false
  return {
    type: 'realtime' as const,
    model,
    output_modalities: voiceOn ? (['audio'] as const) : (['text'] as const),
    instructions: dashboardInstructions(input),
    audio: {
      input: {
        turn_detection: { type: REALTIME_TURN_DETECTION },
        transcription: { model: REALTIME_TRANSCRIPTION_MODEL },
      },
      output: { voice },
    },
  }
}

function redact(text: string): string {
  return text.replace(/sk-[A-Za-z0-9_-]+/g, '[redacted]').replace(/ek_[A-Za-z0-9_-]+/g, '[redacted]').slice(0, 400)
}

async function readOpenAI(response: Response): Promise<{ text: string; json: Record<string, unknown> | null }> {
  const text = await response.text()
  try {
    return { text, json: JSON.parse(text) as Record<string, unknown> }
  } catch {
    return { text, json: null }
  }
}

function openAIMessage(json: Record<string, unknown> | null, text: string, status: number): string {
  const error = json?.error
  if (error && typeof error === 'object' && 'message' in error && typeof error.message === 'string') return redact(error.message)
  return redact(text || `openai_${status}`)
}

function secretValue(json: Record<string, unknown> | null): string {
  if (!json) return ''
  if (typeof json.value === 'string') return json.value
  const nested = json.client_secret
  if (nested && typeof nested === 'object' && 'value' in nested && typeof nested.value === 'string') return nested.value
  return ''
}

export async function mintRealtimeSecret(sub: string, input: RealtimeSessionInput): Promise<{ value: string; model: string }> {
  const key = process.env.OPENAI_API_KEY?.trim() ?? ''
  if (!key) throw Object.assign(new Error('no_key'), { reason: 'auth', status: 502 })
  let last = 'realtime_secret_failed'
  for (const model of REALTIME_MODELS) {
    const response = await fetch('https://api.openai.com/v1/realtime/client_secrets', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${key}`,
        'Content-Type': 'application/json',
        'OpenAI-Safety-Identifier': realtimeSafetyId(sub),
      },
      body: JSON.stringify({ expires_after: { anchor: 'created_at', seconds: 600 }, session: realtimeSessionConfig(input, model) }),
    })
    const parsed = await readOpenAI(response)
    const value = secretValue(parsed.json)
    if (response.ok && value) return { value, model }
    last = openAIMessage(parsed.json, parsed.text, response.status)
    if (response.status === 401 || response.status === 403) break
  }
  throw Object.assign(new Error(last), { reason: 'session', status: 502 })
}

export async function exchangeRealtimeCall(sub: string, sdp: string, input: RealtimeSessionInput): Promise<{ sdp: string; model: string }> {
  const key = process.env.OPENAI_API_KEY?.trim() ?? ''
  if (!key) throw Object.assign(new Error('no_key'), { reason: 'auth', status: 502 })
  let last = 'realtime_call_failed'
  for (const model of REALTIME_MODELS) {
    const form = new FormData()
    form.set('sdp', sdp)
    form.set('session', JSON.stringify(realtimeSessionConfig(input, model)))
    const response = await fetch('https://api.openai.com/v1/realtime/calls', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${key}`,
        'OpenAI-Safety-Identifier': realtimeSafetyId(sub),
      },
      body: form,
    })
    const parsed = await readOpenAI(response)
    if (response.ok && parsed.text.includes('v=0')) return { sdp: parsed.text, model }
    last = openAIMessage(parsed.json, parsed.text, response.status)
    if (response.status === 401 || response.status === 403) break
  }
  throw Object.assign(new Error(last), { reason: 'session', status: 502 })
}
