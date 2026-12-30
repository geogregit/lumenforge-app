import assert from 'node:assert/strict'
import test from 'node:test'
import { SPEECH_MIME, SPEECH_MODEL, SPEECH_SPEED, SPEECH_VOICE, speechBody, speechInstructions } from '../lib/allayVoice.ts'
import { handleTtsRequest } from '../lib/server/tts-handler.ts'

test('Allay speech uses Vivy coral mp3 settings', () => {
  const body = speechBody('Hello from Allay.', 'English')
  assert.equal(body.model, 'gpt-4o-mini-tts')
  assert.equal(body.voice, 'coral')
  assert.equal(body.response_format, 'mp3')
  assert.equal(body.speed, 1)
  assert.equal(SPEECH_MODEL, 'gpt-4o-mini-tts')
  assert.equal(SPEECH_VOICE, 'coral')
  assert.equal(SPEECH_SPEED, 1)
  assert.equal(SPEECH_MIME, 'audio/mpeg')
  assert.equal(
    speechInstructions('English'),
    'Speak in a warm, clear, engaging, conversational mentor voice at a natural everyday pace. Sound human and present, never robotic, monotone, or dragging. Speak only the written words, in English. Do not add, remove, or rephrase any words. Do not add an introduction or a closing.',
  )
})

test('tts returns audio/mpeg from a mocked synthesizer', async () => {
  const request = new Request('http://localhost/api/tts', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ text: 'Hello from Allay.', language: 'English' }),
  })
  const response = await handleTtsRequest(request, {
    signedIn: true,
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

test('tts refuses a signed-out caller and a missing key', async () => {
  const request = () => new Request('http://localhost/api/tts', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ text: 'Hello from Allay.' }),
  })
  const signedOut = await handleTtsRequest(request(), { signedIn: false, openaiKey: 'sk-test', synthesize: async () => new ArrayBuffer(32) })
  assert.equal(signedOut.status, 401)
  const missing = await handleTtsRequest(request(), { signedIn: true, openaiKey: '', synthesize: async () => new ArrayBuffer(32) })
  assert.equal(missing.status, 502)
})
