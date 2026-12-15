import assert from 'node:assert/strict'
import test from 'node:test'
import {
  OAUTH_SCOPES,
  completeOutlookCallback,
  outlookAuthorizeUrl,
  packOAuthCookie,
  sendOutlookMail,
} from '../lib/microsoft-oauth.ts'

const sessionUser = '11111111-1111-4111-8111-111111111111'
const otherUser = '22222222-2222-4222-8222-222222222222'
const state = '9f8e7d6c5b4a39281706f5e4d3c2b1a0'
const env = {
  clientId: 'test-client',
  clientSecret: 'test-secret',
  redirectUri: 'https://app.example/api/auth/callback/microsoft',
}

test('the authorize URL asks for offline access, profile, and send mail', () => {
  const url = outlookAuthorizeUrl({ clientId: env.clientId, redirectUri: env.redirectUri, state })
  const scope = url.searchParams.get('scope') || ''
  assert.match(scope, /offline_access/)
  assert.match(scope, /User\.Read/)
  assert.match(scope, /Mail\.Send/)
  assert.equal(url.searchParams.get('state'), state)
  assert.equal(scope, OAUTH_SCOPES)
})

test('the callback does not call Microsoft when the session is missing', async () => {
  let called = false
  const result = await completeOutlookCallback({
    queryState: otherUser,
    cookieValue: packOAuthCookie({ state: otherUser, userId: otherUser, nextPath: '/settings' }),
    sessionUserId: null,
    code: 'auth-code',
    fetchImpl: async () => {
      called = true
      return new Response('{}')
    },
  })
  assert.deepEqual(result, { ok: false, error: 'sign_in' })
  assert.equal(called, false)
})

test('the callback ignores a state value that is someone else’s user id', async () => {
  const result = await completeOutlookCallback({
    queryState: otherUser,
    cookieValue: null,
    sessionUserId: sessionUser,
    code: 'auth-code',
    env,
    fetchImpl: async () => {
      throw new Error('Microsoft should not be called')
    },
  })
  assert.deepEqual(result, { ok: false, error: 'state' })
})

test('the callback rejects a cookie bound to a different user than the session', async () => {
  const result = await completeOutlookCallback({
    queryState: state,
    cookieValue: packOAuthCookie({ state, userId: otherUser, nextPath: '/settings' }),
    sessionUserId: sessionUser,
    code: 'auth-code',
    env,
    fetchImpl: async () => {
      throw new Error('Microsoft should not be called')
    },
  })
  assert.deepEqual(result, { ok: false, error: 'state' })
})

test('a valid callback stores the session user and the mailbox from Graph', async () => {
  const calls: string[] = []
  const result = await completeOutlookCallback({
    queryState: state,
    cookieValue: packOAuthCookie({ state, userId: sessionUser, nextPath: '/settings' }),
    sessionUserId: sessionUser,
    code: 'auth-code',
    now: Date.parse('2026-12-15T12:00:00Z'),
    env,
    fetchImpl: async (url, init) => {
      const href = String(url)
      calls.push(href)
      if (href.includes('/oauth2/v2.0/token')) {
        const body = String(init?.body || '')
        assert.match(body, /grant_type=authorization_code/)
        assert.equal(body.includes(sessionUser), false)
        assert.equal(body.includes(otherUser), false)
        return Response.json({
          access_token: 'access-token',
          refresh_token: 'refresh-token',
          expires_in: 3600,
          scope: OAUTH_SCOPES,
        })
      }
      if (href.includes('/v1.0/me')) {
        return Response.json({ mail: 'counselor@example.com', userPrincipalName: 'counselor@example.com' })
      }
      throw new Error(`unexpected ${href}`)
    },
  })
  assert.equal(result.ok, true)
  if (!result.ok) return
  assert.equal(result.userId, sessionUser)
  assert.notEqual(result.userId, state)
  assert.equal(result.accountEmail, 'counselor@example.com')
  assert.equal(result.scopes, OAUTH_SCOPES)
  assert.equal(calls.length, 2)
})

test('sendMail refreshes an expired token and posts to Graph', async () => {
  const result = await sendOutlookMail({
    accessToken: 'expired-access',
    refreshToken: 'refresh-token',
    expiresAt: new Date(Date.now() - 60_000).toISOString(),
    to: 'client@example.com',
    subject: 'Visit on Tuesday',
    body: 'Hello, this confirms your visit.',
    env,
    fetchImpl: async (url, init) => {
      const href = String(url)
      if (href.includes('/oauth2/v2.0/token')) {
        return Response.json({ access_token: 'fresh-access', refresh_token: 'fresh-refresh', expires_in: 3600 })
      }
      assert.match(href, /\/me\/sendMail$/)
      const headers = init?.headers as Record<string, string>
      assert.equal(headers.Authorization, 'Bearer fresh-access')
      const payload = JSON.parse(String(init?.body))
      assert.equal(payload.message.subject, 'Visit on Tuesday')
      assert.equal(payload.message.toRecipients[0].emailAddress.address, 'client@example.com')
      assert.equal(payload.saveToSentItems, true)
      return new Response(null, { status: 202 })
    },
  })
  assert.equal(result.ok, true)
  assert.equal(result.refreshed, true)
  if (result.ok) assert.equal(result.accessToken, 'fresh-access')
})

test('a Graph error does not report the email as sent', async () => {
  const result = await sendOutlookMail({
    accessToken: 'fresh-access',
    refreshToken: 'refresh-token',
    expiresAt: new Date(Date.now() + 3_600_000).toISOString(),
    to: 'client@example.com',
    subject: 'Visit',
    body: 'Hello',
    fetchImpl: async (url) => {
      assert.match(String(url), /\/me\/sendMail$/)
      return new Response('no', { status: 403 })
    },
  })
  assert.equal(result.ok, false)
  if (!result.ok) {
    assert.match(result.error, /did not send/)
    assert.equal(/success/i.test(result.error), false)
  }
})
