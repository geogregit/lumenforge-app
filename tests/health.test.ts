import assert from 'node:assert/strict'
import test from 'node:test'
import { healthStatus } from '../lib/health.ts'

test('health reports openaiVoice from the server key and never browser voice', () => {
  assert.deepEqual(healthStatus({ OPENAI_API_KEY: 'sk-test' }), {
    openaiVoice: true,
    browserVoice: false,
    ttsModel: 'gpt-realtime-2.1-mini',
  })
  assert.deepEqual(healthStatus({ OPENAI_API_KEY: '  ' }), {
    openaiVoice: false,
    browserVoice: false,
    ttsModel: 'gpt-realtime-2.1-mini',
  })
  assert.deepEqual(healthStatus({}), {
    openaiVoice: false,
    browserVoice: false,
    ttsModel: 'gpt-realtime-2.1-mini',
  })
})
