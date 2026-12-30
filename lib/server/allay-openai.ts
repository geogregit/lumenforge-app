import { SPEECH_MIME, SPEECH_MODEL, SPEECH_VOICE, speechBody } from '@/lib/allayVoice'

const CHAT_URL = 'https://api.openai.com/v1/chat/completions'
const SPEECH_URL = 'https://api.openai.com/v1/audio/speech'

export const TEXT_MODEL = 'gpt-4o-mini'
export { SPEECH_MIME, SPEECH_MODEL, SPEECH_VOICE, speechBody }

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

export async function synthesize(text: string, language = 'English', fetchImpl: FetchLike = fetch): Promise<ArrayBuffer> {
  let last = 'tts_unavailable'
  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      const response = await fetchImpl(SPEECH_URL, {
        method: 'POST',
        headers: { authorization: `Bearer ${key()}`, 'content-type': 'application/json' },
        body: JSON.stringify(speechBody(text, language)),
        signal: AbortSignal.timeout(30_000),
      })
      if (!response.ok) {
        last = 'tts_unavailable'
      } else {
        const bytes = Buffer.from(await response.arrayBuffer())
        if (bytes.length >= 16) return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength)
        last = 'tts_unavailable'
      }
    } catch (error) {
      last = error instanceof Error ? error.message : 'tts_unavailable'
    }
    if (attempt < 2) await new Promise((resolve) => setTimeout(resolve, 280 * (attempt + 1)))
  }
  throw new Error(last)
}
