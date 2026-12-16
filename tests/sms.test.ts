import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { fileURLToPath } from 'node:url'
import { sendSms, smsCredentials, toE164, TEXTING_OFF } from '../lib/sms.ts'
import { isEncryptedToken } from '../lib/token-crypto.ts'

test('a phone number becomes a country code when it is ten digits', () => {
  assert.equal(toE164('(555) 010-0100'), '+15550100100')
  assert.equal(toE164('15550100100'), '+15550100100')
  assert.equal(toE164('+44 20 7946 0958'), '+442079460958')
  assert.equal(toE164('123'), null)
})

test('texting stays off until the account, token, and from number are set', async () => {
  const previous = {
    sid: process.env.TWILIO_ACCOUNT_SID,
    token: process.env.TWILIO_AUTH_TOKEN,
    from: process.env.TWILIO_FROM_NUMBER,
  }
  delete process.env.TWILIO_ACCOUNT_SID
  delete process.env.TWILIO_AUTH_TOKEN
  delete process.env.TWILIO_FROM_NUMBER
  try {
    assert.equal(smsCredentials().configured, false)
    let called = false
    const result = await sendSms('5550100100', 'Hello', async () => {
      called = true
      return new Response('no')
    })
    assert.equal(called, false)
    assert.equal(result.ok, false)
    if (!result.ok) assert.equal(result.error, TEXTING_OFF)
  } finally {
    if (previous.sid === undefined) delete process.env.TWILIO_ACCOUNT_SID
    else process.env.TWILIO_ACCOUNT_SID = previous.sid
    if (previous.token === undefined) delete process.env.TWILIO_AUTH_TOKEN
    else process.env.TWILIO_AUTH_TOKEN = previous.token
    if (previous.from === undefined) delete process.env.TWILIO_FROM_NUMBER
    else process.env.TWILIO_FROM_NUMBER = previous.from
  }
})

test('a text is sent only when the provider accepts it', async () => {
  process.env.TWILIO_ACCOUNT_SID = 'AC123'
  process.env.TWILIO_AUTH_TOKEN = 'test-token'
  process.env.TWILIO_FROM_NUMBER = '+15550001111'
  try {
    const accepted = await sendSms('5550100100', 'Visit confirmed', async (url, init) => {
      assert.match(String(url), /\/Accounts\/AC123\/Messages\.json$/)
      const headers = init?.headers as Record<string, string>
      assert.match(headers.Authorization, /^Basic /)
      const body = String(init?.body)
      assert.match(body, /To=%2B15550100100/)
      assert.match(body, /From=%2B15550001111/)
      assert.equal(body.includes('test-token'), false)
      return new Response('{"sid":"SM1"}', { status: 201 })
    })
    assert.equal(accepted.ok, true)

    const rejected = await sendSms('5550100100', 'Visit confirmed', async () => new Response('no', { status: 400 }))
    assert.equal(rejected.ok, false)
    if (!rejected.ok) assert.equal(rejected.error, 'The text was not accepted.')
  } finally {
    delete process.env.TWILIO_ACCOUNT_SID
    delete process.env.TWILIO_AUTH_TOKEN
    delete process.env.TWILIO_FROM_NUMBER
  }
})

test('sending an email from a client profile does not send a text', () => {
  const source = readFileSync(fileURLToPath(new URL('../app/api/clients/[id]/email/route.ts', import.meta.url)), 'utf8')
  assert.equal(source.includes('sendSms'), false)
  assert.equal(source.includes('alsoText'), false)
})

test('a plaintext mailbox token is not treated as encrypted', () => {
  assert.equal(isEncryptedToken('plaintext-access-token'), false)
  assert.equal(isEncryptedToken('v1.only-two'), false)
  assert.equal(isEncryptedToken('v1.iv.tag.data'), true)
})
