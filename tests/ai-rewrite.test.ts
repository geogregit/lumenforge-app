import assert from 'node:assert/strict'
import test from 'node:test'
import { AI_OFF_MESSAGE, buildRewritePrompt, rewriteDraft } from '../lib/ai.ts'

test('rewrite stays off without a key and the prompt does not add a client name', async () => {
  const previous = process.env.AI_API_KEY
  delete process.env.AI_API_KEY
  try {
    const result = await rewriteDraft('Sat together and talked about the week.', ['Short sentences. Warm close.'])
    assert.equal(result.ok, false)
    if (!result.ok) assert.equal(result.error, AI_OFF_MESSAGE)
  } finally {
    if (previous === undefined) delete process.env.AI_API_KEY
    else process.env.AI_API_KEY = previous
  }

  const prompt = buildRewritePrompt('Sat together.', ['I write in short lines.'])
  assert.match(prompt.system, /Do not invent/)
  assert.match(prompt.user, /Sat together/)
  assert.equal(prompt.user.includes('Ada'), false)
  assert.equal(prompt.system.includes('Ada'), false)
})