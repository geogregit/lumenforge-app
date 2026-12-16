import assert from 'node:assert/strict'
import test from 'node:test'
import { checkOAuthState, packOAuthCookie } from '../lib/microsoft-oauth.ts'

const sessionUser = '11111111-1111-4111-8111-111111111111'
const otherUser = '22222222-2222-4222-8222-222222222222'
const state = '9f8e7d6c5b4a39281706f5e4d3c2b1a0'

test('a missing session is rejected even when state looks like a user id', () => {
  const result = checkOAuthState({
    queryState: otherUser,
    cookieValue: packOAuthCookie({ state: otherUser, userId: otherUser, nextPath: '/settings' }),
    sessionUserId: null,
  })
  assert.deepEqual(result, { ok: false, error: 'sign_in' })
})

test('state is not accepted as the user id when the cookie is missing', () => {
  const result = checkOAuthState({
    queryState: otherUser,
    cookieValue: null,
    sessionUserId: sessionUser,
  })
  assert.deepEqual(result, { ok: false, error: 'state' })
  assert.equal('userId' in result, false)
})

test('the cookie user must match the signed-in user', () => {
  const result = checkOAuthState({
    queryState: state,
    cookieValue: packOAuthCookie({ state, userId: otherUser, nextPath: '/settings' }),
    sessionUserId: sessionUser,
  })
  assert.deepEqual(result, { ok: false, error: 'state' })
})

test('a mismatched query state is rejected', () => {
  const result = checkOAuthState({
    queryState: 'different-state',
    cookieValue: packOAuthCookie({ state, userId: sessionUser, nextPath: '/help' }),
    sessionUserId: sessionUser,
  })
  assert.deepEqual(result, { ok: false, error: 'state' })
})

test('a matching cookie and session returns the session user, not the raw state', () => {
  const result = checkOAuthState({
    queryState: state,
    cookieValue: packOAuthCookie({ state, userId: sessionUser, nextPath: '/help' }),
    sessionUserId: sessionUser,
  })
  assert.deepEqual(result, { ok: true, userId: sessionUser, nextPath: '/help' })
  assert.notEqual(result.ok && result.userId, state)
})
