import { Mp3Encoder } from '@breezystack/lamejs'
import { SPEECH_MODEL, SPEECH_PCM_RATE, SPEECH_VOICE, speechSession } from '@/lib/allayVoice'
import { speechDiffersMaterially } from '@/lib/speechFidelity'

type FetchLike = typeof fetch

export type SpeechClip = {
  pcm: Buffer
  transcript: string
}

export type SpeechSocket = {
  send: (data: string) => void
  close: () => void
  addEventListener: (type: 'message' | 'error' | 'close', listener: (event: { data?: unknown }) => void) => void
}

export type SpeechDeps = {
  key?: string
  connect?: (url: string, key: string) => SpeechSocket
  encode?: (pcm: Buffer) => Buffer
  log?: (message: string) => void
}

function apiKey(explicit?: string): string {
  const value = (explicit ?? process.env.OPENAI_API_KEY ?? '').trim()
  if (!value) throw new Error('no_key')
  return value
}

export { speechDiffersMaterially }

export function pcmToMp3(pcm: Buffer): Buffer {
  const encoder = new Mp3Encoder(1, SPEECH_PCM_RATE, 64)
  const samples = new Int16Array(pcm.buffer, pcm.byteOffset, Math.floor(pcm.byteLength / 2))
  const parts: Buffer[] = []
  for (let offset = 0; offset < samples.length; offset += 1152) {
    const chunk = encoder.encodeBuffer(samples.subarray(offset, offset + 1152))
    if (chunk.length) parts.push(Buffer.from(chunk))
  }
  const tail = encoder.flush()
  if (tail.length) parts.push(Buffer.from(tail))
  const mp3 = Buffer.concat(parts)
  if (mp3.length < 16) throw new Error('tts_unavailable')
  return mp3
}

function defaultConnect(url: string, key: string): SpeechSocket {
  const Socket = WebSocket as unknown as {
    new (url: string, options: { headers: Record<string, string> }): SpeechSocket
  }
  return new Socket(url, { headers: { Authorization: `Bearer ${key}` } })
}

function messageText(data: unknown): string {
  if (typeof data === 'string') return data
  if (data instanceof ArrayBuffer) return Buffer.from(data).toString('utf8')
  if (ArrayBuffer.isView(data)) return Buffer.from(data.buffer, data.byteOffset, data.byteLength).toString('utf8')
  return ''
}

export async function readRealtimeSpeech(
  text: string,
  language: string,
  deps: SpeechDeps = {},
): Promise<SpeechClip> {
  const key = apiKey(deps.key)
  const connect = deps.connect ?? defaultConnect
  const session = speechSession(language)
  const socket = connect(`wss://api.openai.com/v1/realtime?model=${SPEECH_MODEL}`, key)

  return await new Promise<SpeechClip>((resolve, reject) => {
    const chunks: Buffer[] = []
    let transcript = ''
    let settled = false
    const timer = setTimeout(() => finish(new Error('tts_unavailable')), 45_000)

    const finish = (error?: Error, clip?: SpeechClip) => {
      if (settled) return
      settled = true
      clearTimeout(timer)
      try {
        socket.close()
      } catch {
        /* already closed */
      }
      if (error) reject(error)
      else if (clip) resolve(clip)
      else reject(new Error('tts_unavailable'))
    }

    const send = (payload: unknown) => socket.send(JSON.stringify(payload))

    socket.addEventListener('error', () => finish(new Error('tts_unavailable')))
    socket.addEventListener('close', () => {
      if (!settled) finish(new Error('tts_unavailable'))
    })
    socket.addEventListener('message', (event) => {
      let payload: { type?: string; delta?: string; transcript?: string; error?: { message?: string } } = {}
      try {
        payload = JSON.parse(messageText(event.data)) as typeof payload
      } catch {
        return
      }
      if (payload.type === 'session.created') {
        send({ type: 'session.update', session })
        return
      }
      if (payload.type === 'session.updated') {
        send({
          type: 'conversation.item.create',
          item: {
            type: 'message',
            role: 'user',
            content: [{ type: 'input_text', text }],
          },
        })
        send({ type: 'response.create', response: { output_modalities: ['audio'] } })
        return
      }
      if (payload.type === 'response.output_audio.delta' && payload.delta) {
        chunks.push(Buffer.from(payload.delta, 'base64'))
        return
      }
      if (payload.type === 'response.output_audio_transcript.delta' && payload.delta) {
        transcript += payload.delta
        return
      }
      if (payload.type === 'response.output_audio_transcript.done' && payload.transcript) {
        transcript = payload.transcript
        return
      }
      if (payload.type === 'error') {
        finish(new Error('tts_unavailable'))
        return
      }
      if (payload.type === 'response.done') {
        const pcm = Buffer.concat(chunks)
        if (pcm.length < 16) finish(new Error('tts_unavailable'))
        else finish(undefined, { pcm, transcript: transcript.trim() })
      }
    })
  })
}

export async function synthesize(text: string, language = 'English', _fetchImpl?: FetchLike, deps: SpeechDeps = {}): Promise<ArrayBuffer> {
  const log = deps.log ?? ((message: string) => console.warn(message))
  const encode = deps.encode ?? pcmToMp3
  let clip = await readRealtimeSpeech(text, language, deps)
  if (speechDiffersMaterially(text, clip.transcript)) {
    log(`[Allay speech] transcript differed from the requested text; retrying once. model=${SPEECH_MODEL} voice=${SPEECH_VOICE}`)
    clip = await readRealtimeSpeech(text, language, deps)
    if (speechDiffersMaterially(text, clip.transcript)) {
      log(`[Allay speech] transcript still differed after retry. model=${SPEECH_MODEL} voice=${SPEECH_VOICE}`)
    }
  }
  const mp3 = encode(clip.pcm)
  const copy = new Uint8Array(mp3.byteLength)
  copy.set(mp3)
  return copy.buffer
}
