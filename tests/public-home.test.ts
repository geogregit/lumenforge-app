import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import test from 'node:test'
import { business } from '../config/business.ts'
import { SMS_OPT_OUT_HELP, SMS_PROGRAM_DESCRIPTION } from '../lib/sms-program.ts'

const root = join(import.meta.dirname, '..')

test('the public homepage names the business, contact details, SMS terms, and policy links', () => {
  const home = readFileSync(join(root, 'components/PublicHome.tsx'), 'utf8')
  const page = readFileSync(join(root, 'app/page.tsx'), 'utf8')
  assert.match(home, /business\.legalName/)
  assert.match(home, /business\.contactEmail/)
  assert.match(home, /business\.contactPhone/)
  assert.match(home, /href="\/login"/)
  assert.match(home, /Sign in/)
  assert.match(home, /href="\/privacy"/)
  assert.match(home, /href="\/terms"/)
  assert.match(home, /href="\/sms-consent"/)
  assert.match(home, /SMS_PROGRAM_DESCRIPTION/)
  assert.match(home, /SMS_OPT_OUT_HELP/)
  assert.match(home, /Reply STOP to opt out/)
  assert.match(home, /Reply HELP for help/)
  assert.match(page, /robots:/)
  assert.match(page, /index: true/)
  assert.equal(page.includes('noindex'), false)
  assert.equal(business.legalName, 'Allay Abode LLC')
  assert.equal(business.contactEmail, 'contact@allayabode.com')
  assert.equal(business.contactPhone, '+1 (833) 805-3665')
  assert.match(SMS_PROGRAM_DESCRIPTION, /Allay Abode LLC/)
  assert.equal(SMS_OPT_OUT_HELP, 'Reply STOP to opt out at any time. Reply HELP for help, or email contact@allayabode.com.')
})

test('the sign-in page links privacy, terms, and SMS consent', () => {
  const login = readFileSync(join(root, 'app/login/page.tsx'), 'utf8')
  assert.match(login, /href="\/privacy"/)
  assert.match(login, /href="\/terms"/)
  assert.match(login, /href="\/sms-consent"/)
})
