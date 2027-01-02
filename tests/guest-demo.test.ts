import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import test from 'node:test'
import {
  GUEST_DEMO_SEED,
  OWNER_ONLY_NOTE,
  PREVIEW_ONLY_NOTE,
  loadGuestDemoState,
  rescheduleDemoVisit,
  saveGuestDemoState,
} from '../lib/guest-demo.ts'
import {
  DEMO_SITE_CHAT_LIMIT,
  DEMO_SITE_REALTIME_LIMIT,
  DEMO_SITE_TTS_LIMIT,
  DEMO_VISITOR_CHAT_LIMIT,
  DEMO_VISITOR_REALTIME_LIMIT,
  DEMO_VISITOR_TTS_LIMIT,
} from '../lib/study.ts'
import { allowsSignedOut, isGuestDemoPath, isPublicPath } from '../lib/public-routes.ts'
import { createMemoryStudyStore, createUnavailableStudyStore } from '../lib/server/study-store.ts'
import { consumeStudyQuota } from '../lib/server/study-guard.ts'
import { setStudyStoreForTests } from '../lib/server/study-store.ts'

const root = join(import.meta.dirname, '..')

function memoryStorage() {
  const data = new Map<string, string>()
  return {
    getItem(key: string) { return data.get(key) ?? null },
    setItem(key: string, value: string) { data.set(key, value) },
  }
}

test('the guest demo is public and uses only seeded sample data', () => {
  assert.equal(isPublicPath('/dashboard/demo'), true)
  assert.equal(allowsSignedOut('/dashboard/demo'), true)
  assert.equal(isGuestDemoPath('/api/demo/help'), true)
  assert.equal(allowsSignedOut('/apps/edit'), false)
  assert.equal(GUEST_DEMO_SEED.visits.length > 0, true)
  assert.equal(GUEST_DEMO_SEED.clients.some((client) => /george|allay abode/i.test(client.name)), false)
  const demo = readFileSync(join(root, 'components/GuestDemo.tsx'), 'utf8')
  const page = readFileSync(join(root, 'app/dashboard/demo/page.tsx'), 'utf8')
  assert.equal(demo.includes('createClient'), false)
  assert.equal(demo.includes('/api/clients'), false)
  assert.equal(demo.includes('/api/appointments'), false)
  assert.equal(demo.includes('/api/sms'), false)
  assert.equal(demo.includes('supabase'), false)
  assert.equal(demo.includes('fetch('), false)
  assert.match(demo, /Guest demo/)
  assert.match(demo, /Sign in to your real dashboard/)
  assert.match(demo, /OWNER_ONLY_NOTE/)
  assert.match(demo, /PREVIEW_ONLY_NOTE/)
  assert.equal(page.includes('WorkspaceProvider'), false)
  assert.equal(OWNER_ONLY_NOTE, 'Available on your own dashboard')
  assert.equal(PREVIEW_ONLY_NOTE, 'preview only')
})

test('guest demo changes stay in browser storage', () => {
  const storage = memoryStorage()
  const start = loadGuestDemoState(storage)
  const next = rescheduleDemoVisit(start, 'v1', 'Tomorrow, 3:00 PM')
  saveGuestDemoState(next, storage)
  const loaded = loadGuestDemoState(storage)
  assert.equal(loaded.visits[0]?.when, 'Tomorrow, 3:00 PM')
  assert.equal(loaded.visits[0]?.status, 'rescheduled')
})

test('demo Allay caps are enforced per visitor and site-wide', async () => {
  assert.equal(DEMO_VISITOR_CHAT_LIMIT, 3)
  assert.equal(DEMO_VISITOR_TTS_LIMIT, 6)
  assert.equal(DEMO_VISITOR_REALTIME_LIMIT, 1)
  assert.equal(DEMO_SITE_CHAT_LIMIT, 60)
  assert.equal(DEMO_SITE_TTS_LIMIT, 150)
  assert.equal(DEMO_SITE_REALTIME_LIMIT, 10)

  const store = createMemoryStudyStore()
  const day = '2027-01-01'
  for (let i = 0; i < 3; i += 1) {
    assert.equal((await store.consume({ day, cookieId: 'demo-cookie', ipHash: 'demo-ip', kind: 'chat', nowMs: 1_000 + i * 6_000 })).ok, true)
  }
  assert.deepEqual(await store.consume({ day, cookieId: 'demo-cookie', ipHash: 'other-ip', kind: 'chat', nowMs: 30_000 }), { ok: false, reason: 'limit' })

  assert.equal((await store.consume({ day, cookieId: 'voice-cookie', ipHash: 'voice-ip', kind: 'realtime', nowMs: 40_000 })).ok, true)
  assert.deepEqual(await store.consume({ day, cookieId: 'voice-cookie', ipHash: 'voice-ip-2', kind: 'realtime', nowMs: 50_000 }), { ok: false, reason: 'limit' })

  for (let i = 0; i < DEMO_SITE_CHAT_LIMIT; i += 1) {
    const result = await store.consume({ day: '2027-01-02', cookieId: `c-${i}`, ipHash: `i-${i}`, kind: 'chat', nowMs: 1_000 + i * 6_000 })
    assert.equal(result.ok, true)
  }
  assert.deepEqual(
    await store.consume({ day: '2027-01-02', cookieId: 'c-extra', ipHash: 'i-extra', kind: 'chat', nowMs: 500_000 }),
    { ok: false, reason: 'limit' },
  )
})

test('demo counters fail closed when the store is unavailable', async () => {
  setStudyStoreForTests(createUnavailableStudyStore())
  process.env.SUPABASE_SERVICE_ROLE_KEY = 'test-study-secret'
  try {
    const quota = await consumeStudyQuota(new Request('http://localhost/api/demo/help', {
      method: 'POST',
      headers: { origin: 'http://localhost', 'sec-fetch-site': 'same-origin', 'x-forwarded-for': '198.51.100.40' },
    }), 'chat')
    assert.deepEqual(quota.result, { ok: false, reason: 'unavailable' })
  } finally {
    setStudyStoreForTests(null)
  }
})

test('demo Allay routes stay off authenticated data APIs and outbound sends', () => {
  const help = readFileSync(join(root, 'lib/server/demo-handler.ts'), 'utf8')
  const allay = readFileSync(join(root, 'components/Allay.tsx'), 'utf8')
  const overlay = readFileSync(join(root, 'src/allay/AllayOverlay.tsx'), 'utf8')
  const study = readFileSync(join(root, 'components/StudyPage.tsx'), 'utf8')
  assert.equal(help.includes('currentUser'), false)
  assert.equal(help.includes('/api/sms'), false)
  assert.equal(help.includes('sendMail'), false)
  assert.match(help, /consumeStudyQuota\(request, 'chat'\)/)
  assert.match(help, /consumeStudyQuota\(request, 'tts'\)/)
  assert.match(help, /consumeStudyQuota\(request, 'realtime'\)/)
  assert.match(allay, /\/api\/demo\/help/)
  assert.match(allay, /\/api\/demo\/tts/)
  assert.match(overlay, /\/api\/demo\/realtime\/session/)
  assert.match(overlay, /demoPage/)
  assert.match(study, /Guest demo/)
  const migration = readFileSync(join(root, 'supabase/migrations/20270101060000_study_usage.sql'), 'utf8')
  assert.match(migration, /p_visitor_chat_limit/)
  assert.match(migration, /realtime_started_at/)
})

test('the Okta-style demo launcher adds clients, books visits, and keeps names fictional', async () => {
  const lib = await import('../lib/guest-demo.ts')
  const start = structuredClone(lib.GUEST_DEMO_SEED)
  const names = JSON.stringify(start)
  assert.equal(/Maren|Luis|Priya|Avery|Jonah|Samira|Jane Demo/.test(names), false)
  assert.match(names, /Sample Client A/)
  const added = lib.addDemoClient(start, 'Sample Client D', 'East side')
  assert.equal(added.clients.length, start.clients.length + 1)
  assert.equal(added.clients.at(-1)?.name, 'Sample Client D')
  const booked = lib.bookDemoVisit(added, 'Sample Client D', 'Tomorrow, 10:00 AM', 'Wellness check')
  assert.equal(booked.visits.length, start.visits.length + 1)
  assert.equal(booked.calendar.at(-1)?.title, 'Sample Client D visit')
  const done = lib.toggleDemoTask(start, 't1')
  assert.equal(done.tasks[0]?.done, true)

  const storage = memoryStorage()
  storage.setItem(lib.GUEST_DEMO_STORAGE_KEY, JSON.stringify({
    visits: [{ id: 'v1', client: ['Maren', 'Holt'].join(' '), when: 'Today, 9:00 AM', service: 'Wellness check', status: 'scheduled' }],
    clients: [{ id: 'c1', name: ['Priya', 'Shah'].join(' '), area: 'West park' }],
  }))
  const migrated = lib.loadGuestDemoState(storage)
  assert.equal(migrated.visits[0]?.client, 'Sample Client A')
  assert.equal(migrated.clients[0]?.name, 'Sample Client C')
  assert.equal(migrated.tasks.length > 0, true)

  const demo = readFileSync(join(root, 'components/GuestDemo.tsx'), 'utf8')
  for (const needle of ['Recently used', 'Favorites', 'demo-search', 'demo-add-client', 'demo-book', 'demo-admin', 'Integrations', 'Disable Allay', 'setup-offer', 'AllayGreeting', 'Guest demo']) {
    assert.equal(demo.includes(needle), true, needle)
  }
  assert.equal(demo.includes('fetch('), false)
  assert.equal(demo.includes('supabase'), false)
  const settings = readFileSync(join(root, 'app/settings/page.tsx'), 'utf8')
  assert.match(settings, /Disable Allay/)
})
