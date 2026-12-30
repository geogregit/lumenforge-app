import { Mp3Encoder } from '@breezystack/lamejs'
import WebSocket from 'ws'
import { SPEECH_MODEL, SPEECH_PCM_RATE, SPEECH_VOICE, speechSession } from '@/lib/allayVoice'
import { speechDiffersMaterially } from '@/lib/speechFidelity'

type FetchLike = typeof fetch

export type SpeechClip = {
  pcm: Buffer
  transcript: string
}

export type SpeechFailure = {
  status?: number
  code?: string
  message: string
}

export type SpeechSocket = {
  send: (data: string) => void
  close: () => void
  addEventListener: (type: 'message' | 'error' | 'close' | 'unexpected-response', listener: (event: { data?: unknown; status?: number; code?: number; message?: string }) => void) => void
}

export type SpeechDeps = {
  key?: string
  connect?: (url: string, key: string) => SpeechSocket
  encode?: (pcm: Buffer) => Buffer
  log?: (message: string) => void
}

export function redactSpeechLog(text: string): string {
  return text
    .replace(/sk-[A-Za-z0-9_-]+/g, '[redacted]')
    .replace(/ek_[A-Za-z0-9_-]+/g, '[redacted]')
    .replace(/Bearer\s+\S+/gi, 'Bearer [redacted]')
    .slice(0, 400)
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
  const socket = new WebSocket(url, {
    headers: {
      Authorization: `Bearer ${key}`,
    },
  })
  return {
    send: (data) => socket.send(data),
    close: () => socket.close(),
    addEventListener: (type, listener) => {
      if (type === 'message') {
        socket.on('message', (data) => listener({ data }))
        return
      }
      if (type === 'unexpected-response') {
        socket.on('unexpected-response', (_request, response) => {
          const chunks: Buffer[] = []
          response.on('data', (chunk) => chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk)))
          response.on('end', () => {
            listener({
              status: response.statusCode,
              message: Buffer.concat(chunks).toString('utf8'),
            })
          })
        })
        return
      }
      if (type === 'close') {
        socket.on('close', (code, reason) => listener({ code, message: reason.toString() }))
        return
      }
      socket.on('error', (error) => listener({ message: error.message }))
    },
  }
}

function messageText(data: unknown): string {
  if (typeof data === 'string') return data
  if (Buffer.isBuffer(data)) return data.toString('utf8')
  if (data instanceof ArrayBuffer) return Buffer.from(data).toString('utf8')
  if (ArrayBuffer.isView(data)) return Buffer.from(data.buffer, data.byteOffset, data.byteLength).toString('utf8')
  if (Array.isArray(data)) return Buffer.concat(data.map((part) => Buffer.from(part))).toString('utf8')
  return ''
}

function failureError(failure: SpeechFailure): Error {
  const error = new Error(failure.message || 'tts_unavailable') as Error & SpeechFailure
  error.status = failure.status
  error.code = failure.code
  return error
}

export function speechFailureDetails(error: unknown): SpeechFailure {
  if (error && typeof error === 'object') {
    const record = error as { status?: unknown; code?: unknown; message?: unknown }
    return {
      status: typeof record.status === 'number' ? record.status : undefined,
      code: typeof record.code === 'string' ? record.code : undefined,
      message: redactSpeechLog(typeof record.message === 'string' ? record.message : 'tts_unavailable'),
    }
  }
  return { message: 'tts_unavailable' }
}

export async function readRealtimeSpeech(
  text: string,
  language: string,
  deps: SpeechDeps = {},
): Promise<SpeechClip> {
  const key = apiKey(deps.key)
  const connect = deps.connect ?? defaultConnect
  const session = speechSession(language)
  const log = deps.log ?? ((message: string) => console.warn(message))
  const socket = connect(`wss://api.openai.com/v1/realtime?model=${SPEECH_MODEL}`, key)

  return await new Promise<SpeechClip>((resolve, reject) => {
    const chunks: Buffer[] = []
    let transcript = ''
    let settled = false
    const timer = setTimeout(() => finish(failureError({ message: 'tts_timeout' })), 45_000)

    const finish = (error?: Error, clip?: SpeechClip) => {
      if (settled) return
      settled = true
      clearTimeout(timer)
      try {
        socket.close()
      } catch {
        /* already closed */
      }
      if (error) {
        const details = speechFailureDetails(error)
        log(`[Allay speech] realtime tts failed status=${details.status ?? 'none'} code=${details.code ?? 'none'} message=${details.message}`)
        reject(error)
      } else if (clip) resolve(clip)
      else reject(failureError({ message: 'tts_unavailable' }))
    }

    const send = (payload: unknown) => socket.send(JSON.stringify(payload))

    socket.addEventListener('error', (event) => finish(failureError({ message: event.message || 'tts_socket_error' })))
    socket.addEventListener('unexpected-response', (event) => {
      let code = ''
      let message = event.message || 'tts_upgrade_failed'
      try {
        const parsed = JSON.parse(event.message || '') as { error?: { code?: string; message?: string } }
        code = parsed.error?.code || ''
        message = parsed.error?.message || message
      } catch {
        /* body was not JSON */
      }
      finish(failureError({ status: event.status, code, message }))
    })
    socket.addEventListener('close', (event) => {
      if (!settled) finish(failureError({ status: event.code, message: event.message || 'tts_socket_closed' }))
    })
    socket.addEventListener('message', (event) => {
      let payload: {
        type?: string
        delta?: string
        transcript?: string
        error?: { code?: string; message?: string; type?: string }
      } = {}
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
        finish(failureError({
          code: payload.error?.code || payload.error?.type,
          message: payload.error?.message || 'tts_unavailable',
        }))
        return
      }
      if (payload.type === 'response.done') {
        const pcm = Buffer.concat(chunks)
        if (pcm.length < 16) finish(failureError({ message: 'tts_empty_audio' }))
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
