import assert from 'node:assert/strict'
import test from 'node:test'
import { SPEECH_MIME, SPEECH_MODEL, SPEECH_SPEED, SPEECH_VOICE, speechInstructions, speechResponseCreate, speechSession } from '../lib/allayVoice.ts'
import { speechDiffersMaterially } from '../lib/speechFidelity.ts'
import { handleTtsRequest } from '../lib/server/tts-handler.ts'

function ttsRequest(body: unknown, headers: Record<string, string> = {}) {
  return new Request('http://localhost/api/tts', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      origin: 'http://localhost',
      'sec-fetch-site': 'same-origin',
      'x-forwarded-for': headers['x-forwarded-for'] || '203.0.113.10',
      ...headers,
    },
    body: JSON.stringify(body),
  })
}

test('Allay speech uses the realtime coral voice at speed 1', () => {
  const session = speechSession('English')
  assert.equal(session.model, 'gpt-realtime-2.1-mini')
  assert.equal(session.audio.output.voice, 'coral')
  assert.equal(session.audio.output.speed, 1)
  assert.equal(session.audio.output.format.type, 'audio/pcm')
  assert.equal(SPEECH_MODEL, 'gpt-realtime-2.1-mini')
  assert.equal(SPEECH_VOICE, 'coral')
  assert.equal(SPEECH_SPEED, 1)
  assert.equal(SPEECH_MIME, 'audio/mpeg')
  assert.match(session.instructions, /exactly, word for word/)
  const created = speechResponseCreate()
  assert.equal(created.response.audio.output.voice, 'coral')
  assert.equal(created.response.audio.output.format.type, 'audio/pcm')
  assert.equal('speed' in created.response.audio.output, false)
  assert.equal(JSON.stringify(created).includes('speed'), false)
  assert.equal(
    speechInstructions('English'),
    'Speak in a warm, clear, engaging, conversational mentor voice at a natural everyday pace. Sound human and present, never robotic, monotone, or dragging. Speak only the written words, in English. Do not add, remove, or rephrase any words. Do not add an introduction or a closing.',
  )
})

test('tts failure logs redact secrets and keep the OpenAI status and code', async () => {
  const { readFileSync } = await import('node:fs')
  const { join } = await import('node:path')
  const source = readFileSync(join(import.meta.dirname, '..', 'lib/server/allay-tts.ts'), 'utf8')
  const handler = readFileSync(join(import.meta.dirname, '..', 'lib/server/tts-handler.ts'), 'utf8')
  assert.match(source, /from 'ws'/)
  assert.match(source, /unexpected-response/)
  assert.match(source, /status=\$\{details\.status/)
  assert.match(handler, /\/api\/tts failed/)
  assert.match(handler, /\[redacted\]/)
  const warnings: unknown[] = []
  const original = console.warn
  console.warn = (...args: unknown[]) => {
    warnings.push(args)
  }
  try {
    const response = await handleTtsRequest(ttsRequest({ text: 'Hello from Allay.' }), {
      openaiKey: 'sk-test',
      synthesize: async () => {
        const error = new Error('Incorrect API key provided: sk-secretvalue') as Error & { status?: number; code?: string }
        error.status = 401
        error.code = 'invalid_api_key'
        throw error
      },
    })
    assert.equal(response.status, 502)
  } finally {
    console.warn = original
  }
  const logged = JSON.stringify(warnings)
  assert.match(logged, /invalid_api_key/)
  assert.match(logged, /401/)
  assert.equal(logged.includes('sk-secretvalue'), false)
})

test('a materially different transcript is detected and the speech route retries once', async () => {
  const { readFileSync } = await import('node:fs')
  const { join } = await import('node:path')
  const source = readFileSync(join(import.meta.dirname, '..', 'lib/server/allay-tts.ts'), 'utf8')
  assert.equal(speechDiffersMaterially('Hello from Allay.', 'Hello from Allay!'), false)
  assert.equal(speechDiffersMaterially('Hello from Allay.', 'Something else entirely.'), true)
  assert.match(source, /retrying once/)
  assert.match(source, /wss:\/\/api\.openai\.com\/v1\/realtime\?model=/)
  assert.match(source, /pcmToMp3/)
  assert.equal(source.includes('/v1/audio/speech'), false)
})

test('tts returns audio/mpeg from a mocked synthesizer', async () => {
  const response = await handleTtsRequest(ttsRequest({ text: 'Hello from Allay.', language: 'English' }), {
    openaiKey: 'sk-test',
    synthesize: async (text, language) => {
      assert.equal(text, 'Hello from Allay.')
      assert.equal(language, 'English')
      return new Uint8Array(32).buffer
    },
  })
  assert.equal(response.status, 200)
  assert.equal(response.headers.get('content-type'), 'audio/mpeg')
  const bytes = new Uint8Array(await response.arrayBuffer())
  assert.equal(bytes.byteLength, 32)
})

test('tts allows a caller and refuses a missing key', async () => {
  const ok = await handleTtsRequest(ttsRequest({ text: 'Hello from Allay.' }), {
    openaiKey: 'sk-test',
    synthesize: async () => new ArrayBuffer(32),
  })
  assert.equal(ok.status, 200)
  const missing = await handleTtsRequest(ttsRequest({ text: 'Hello from Allay.' }), {
    openaiKey: '',
    synthesize: async () => new ArrayBuffer(32),
  })
  assert.equal(missing.status, 502)
})
