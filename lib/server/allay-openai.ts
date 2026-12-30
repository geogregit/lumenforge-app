import { SPEECH_MIME, SPEECH_MODEL, SPEECH_VOICE, speechSession } from '@/lib/allayVoice'

const CHAT_URL = 'https://api.openai.com/v1/chat/completions'

export const TEXT_MODEL = 'gpt-6-luna'
export { SPEECH_MIME, SPEECH_MODEL, SPEECH_VOICE, speechSession }
export { synthesize } from '@/lib/server/allay-tts'

type FetchLike = typeof fetch

function key(): string {
  const value = process.env.OPENAI_API_KEY?.trim() ?? ''
  if (!value) throw new Error('no_key')
  return value
}

export function hasOpenAI(): boolean {
  return Boolean(process.env.OPENAI_API_KEY?.trim())
}

export async function chatReply(system: string, user: string, timeoutMs = 20_000, fetchImpl: FetchLike = fetch): Promise<string> {
  const response = await fetchImpl(CHAT_URL, {
    method: 'POST',
    headers: { authorization: `Bearer ${key()}`, 'content-type': 'application/json' },
    body: JSON.stringify({
      model: TEXT_MODEL,
      reasoning_effort: 'none',
      temperature: 0.4,
      messages: [
        { role: 'system', content: system },
        { role: 'user', content: user },
      ],
    }),
    signal: AbortSignal.timeout(timeoutMs),
  })
  if (!response.ok) throw new Error('model_unavailable')
  const payload = (await response.json()) as { choices?: { message?: { content?: string } }[] }
  return (payload.choices?.[0]?.message?.content ?? '').trim()
}

