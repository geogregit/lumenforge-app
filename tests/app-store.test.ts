import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import test from 'node:test'
import { APP_STORE_TITLE, PRIVATE_STORE_NOTE, PRIVATE_STORE_URL, STORE_APPS } from '../lib/app-store.ts'
import { allowsSignedOut, isAppStorePath, isPublicPath } from '../lib/public-routes.ts'

const root = join(import.meta.dirname, '..')

test('the public app store lists nine free apps and does not invent learning taglines', () => {
  assert.equal(APP_STORE_TITLE, 'ALLAYABODE AI App Store')
  assert.equal(STORE_APPS.length, 9)
  assert.deepEqual(STORE_APPS.map((app) => app.name), [
    'Allay Business Dashboard',
    'Allay Receptionist',
    'Allay Property',
    'Allay Auto Service',
    'Allay Monitor',
    'Allay Talk',
    'Allay Fitness Trainer',
    'Workday Simulation',
    'AI Study Video Generator',
  ])
  const learning = STORE_APPS.filter((app) => app.category === 'Learning')
  assert.equal(learning.length, 2)
  for (const app of learning) {
    assert.equal(app.tagline, null)
    assert.equal(app.href, PRIVATE_STORE_URL)
    assert.equal(app.note, PRIVATE_STORE_NOTE)
  }
  assert.equal(STORE_APPS.find((app) => app.name === 'Allay Business Dashboard')?.icon, 'grid')
  assert.equal(STORE_APPS.some((app) => app.tagline === 'Practice a real workday'), false)
  assert.equal(STORE_APPS.some((app) => app.tagline === 'Turn notes into study videos'), false)
})

test('the app store page is public, static, and free of paid voice calls', () => {
  assert.equal(isAppStorePath('/apps'), true)
  assert.equal(isPublicPath('/apps'), true)
  assert.equal(allowsSignedOut('/apps'), true)
  assert.equal(isAppStorePath('/apps/edit'), false)
  assert.equal(isPublicPath('/apps/edit'), false)
  const page = readFileSync(join(root, 'app/apps/page.tsx'), 'utf8')
  const store = readFileSync(join(root, 'components/AppStore.tsx'), 'utf8')
  const home = readFileSync(join(root, 'components/PublicHome.tsx'), 'utf8')
  assert.match(page, /index: true/)
  assert.equal(page.includes('noindex'), false)
  assert.equal(page.includes("'use client'"), false)
  assert.equal(store.includes('fetch('), false)
  assert.equal(store.includes('/api/tts'), false)
  assert.equal(store.includes('speechSynthesis'), false)
  assert.match(store, /rel="noopener"/)
  assert.match(store, /target="_blank"/)
  assert.match(store, /PublicFooter/)
  assert.match(store, /Nine free apps from Allay Abode LLC/)
  assert.match(store, /borderRadius: 0/)
  assert.match(home, /href="\/apps"/)
  const privacy = readFileSync(join(root, 'app/privacy/page.tsx'), 'utf8')
  const terms = readFileSync(join(root, 'app/terms/page.tsx'), 'utf8')
  const sms = readFileSync(join(root, 'app/sms-consent/page.tsx'), 'utf8')
  assert.equal(privacy.includes('App Store'), false)
  assert.equal(terms.includes('App Store'), false)
  assert.equal(sms.includes('App Store'), false)
})
