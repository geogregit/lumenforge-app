import assert from 'node:assert/strict'
import test from 'node:test'
import { isAllayPublicPath, isLegalPublicPath, isPublicPath } from '../lib/public-routes.ts'

test('privacy, terms, and sms consent are public without a sign-in', () => {
  for (const path of ['/privacy', '/terms', '/sms-consent', '/privacy/', '/terms/', '/sms-consent/']) {
    assert.equal(isLegalPublicPath(path), true, path)
    assert.equal(isPublicPath(path), true, path)
  }
})

test('nearby paths and the rest of the app stay signed in', () => {
  for (const path of ['/privacy-policy', '/terms-of-use', '/sms-consent/extra', '/clients', '/', '/book', '/api/sms']) {
    assert.equal(isLegalPublicPath(path), false, path)
    assert.equal(isPublicPath(path), false, path)
  }
})

test('the login page stays public', () => {
  assert.equal(isPublicPath('/login'), true)
  assert.equal(isPublicPath('/login/'), true)
  assert.equal(isLegalPublicPath('/login'), false)
})

test('Allay routes stay public so a signed-out visitor is not sent to login', () => {
  for (const path of [
    '/api/health',
    '/api/tts',
    '/api/allay/help',
    '/api/realtime/session',
    '/api/realtime/call',
    '/allay-wake-worklet.js',
  ]) {
    assert.equal(isAllayPublicPath(path), true, path)
    assert.equal(isPublicPath(path), true, path)
  }
  assert.equal(isPublicPath('/api/me'), false)
})
