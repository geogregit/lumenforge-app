import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import test from 'node:test'
import { business } from '../config/business.ts'

const root = join(import.meta.dirname, '..')

test('the public homepage keeps the business facts, sign-in, phone, and SMS opt-in line', () => {
  const home = readFileSync(join(root, 'components/PublicHome.tsx'), 'utf8')
  const page = readFileSync(join(root, 'app/page.tsx'), 'utf8')
  const footer = readFileSync(join(root, 'components/PublicFooter.tsx'), 'utf8')
  assert.match(home, /business\.legalName/)
  assert.match(home, /business\.contactPhone/)
  assert.match(home, /href="\/login"/)
  assert.match(home, /href="\/apps"/)
  assert.match(home, /App Store/)
  assert.match(home, /Sign in/)
  assert.match(home, /Text messages are opt-in/)
  assert.match(home, /Msg & data rates may apply/)
  assert.match(home, /Reply STOP to opt out, HELP for help/)
  assert.match(home, /href="\/sms-consent"/)
  assert.match(home, /PublicFooter/)
  assert.equal(home.includes('href="/privacy"'), false)
  assert.equal(home.includes('href="/terms"'), false)
  assert.match(footer, /© 2026/)
  assert.match(footer, /Privacy Policy/)
  assert.match(footer, /Terms of Service/)
  assert.match(footer, /SMS Terms/)
  assert.match(footer, /mailto:\$\{business\.contactEmail\}/)
  assert.match(page, /robots:/)
  assert.match(page, /index: true/)
  assert.equal(page.includes('noindex'), false)
  assert.equal(business.legalName, 'Allay Abode LLC')
  assert.equal(business.contactEmail, 'contact@allayabode.com')
  assert.equal(business.contactPhone, '+1 (833) 805-3665')
})

test('public pages and the sign-in page use the standard footer', () => {
  for (const file of ['components/PublicHome.tsx', 'components/LegalPage.tsx', 'app/login/page.tsx']) {
    const source = readFileSync(join(root, file), 'utf8')
    assert.match(source, /PublicFooter/, file)
  }
  const footer = readFileSync(join(root, 'components/PublicFooter.tsx'), 'utf8')
  assert.match(footer, /href="\/privacy"/)
  assert.match(footer, /href="\/terms"/)
  assert.match(footer, /href="\/sms-consent"/)
})

test('legal pages keep a last-updated date, contents, and numbered sections', () => {
  const legal = readFileSync(join(root, 'components/LegalPage.tsx'), 'utf8')
  assert.match(legal, /Last updated/)
  assert.match(legal, /Table of contents|Contents/)
  assert.match(legal, /max-w-\[70ch\]/)
  for (const file of ['app/privacy/page.tsx', 'app/terms/page.tsx', 'app/sms-consent/page.tsx']) {
    const source = readFileSync(join(root, file), 'utf8')
    assert.match(source, /updated="December 17, 2026\."/, file)
    assert.match(source, /number=\{1\}/, file)
  }
})
