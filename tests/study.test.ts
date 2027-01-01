import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import test from 'node:test'
import {
  STUDY_BREAK_MESSAGE,
  STUDY_LIMIT_MESSAGE,
  STUDY_NARRATION_MAX_CHARS,
  STUDY_PLAN_MAX_TOKENS,
  STUDY_SITE_NARRATION_LIMIT,
  STUDY_SITE_PLAN_LIMIT,
  STUDY_TOPIC_MAX,
  STUDY_VISITOR_NARRATION_LIMIT,
  STUDY_VISITOR_PLAN_LIMIT,
  chicagoDay,
  cleanNarrationText,
  cleanStudyTopic,
  parseStudyPlan,
} from '../lib/study.ts'
import { allowsSignedOut, isPublicPath, isQuietAllayPath } from '../lib/public-routes.ts'
import { consumeStudyQuota, mintStudyCookie, readStudyCookie } from '../lib/server/study-guard.ts'
import { generateStudyPlan } from '../lib/server/study-plan.ts'
import {
  createMemoryStudyStore,
  createUnavailableStudyStore,
  setStudyStoreForTests,
} from '../lib/server/study-store.ts'
import { handleStudyNarration, handleStudyPlan } from '../lib/server/study-handler.ts'

const root = join(import.meta.dirname, '..')

test('study caps and text limits stay at the published values', () => {
  assert.equal(STUDY_VISITOR_PLAN_LIMIT, 2)
  assert.equal(STUDY_VISITOR_NARRATION_LIMIT, 6)
  assert.equal(STUDY_SITE_PLAN_LIMIT, 40)
  assert.equal(STUDY_SITE_NARRATION_LIMIT, 150)
  assert.equal(STUDY_PLAN_MAX_TOKENS, 1200)
  assert.equal(STUDY_NARRATION_MAX_CHARS, 700)
  assert.equal(STUDY_TOPIC_MAX, 300)
  assert.equal(chicagoDay(new Date('2027-01-01T05:30:00Z')), '2026-12-31')
  assert.equal(cleanStudyTopic(`  ${'a'.repeat(400)}  `).length, 300)
  assert.equal(cleanNarrationText('b'.repeat(900)).length, 700)
})

test('a study plan keeps 3 to 5 short lessons and drops a short reply', () => {
  const plan = parseStudyPlan(JSON.stringify({
    lessons: [
      { title: 'One', summary: 'A', narration: 'First lesson narration.' },
      { title: 'Two', summary: 'B', narration: 'Second lesson narration.' },
      { title: 'Three', summary: 'C', narration: 'Third lesson narration.' },
    ],
  }), 'algebra')
  assert.equal(plan?.lessons.length, 3)
  assert.equal(parseStudyPlan(JSON.stringify({ lessons: [{ title: 'One', narration: 'Only one.' }] }), 'algebra'), null)
})

test('per-visitor caps use the stricter of the signed cookie and the hashed IP', async () => {
  const store = createMemoryStudyStore()
  const day = '2027-01-01'
  for (let i = 0; i < 2; i += 1) {
    const result = await store.consume({ day, cookieId: 'cookie-a', ipHash: 'ip-a', kind: 'plan', nowMs: 1_000 + i * 6_000 })
    assert.equal(result.ok, true)
  }
  const cookieCap = await store.consume({ day, cookieId: 'cookie-a', ipHash: 'ip-b', kind: 'plan', nowMs: 20_000 })
  assert.deepEqual(cookieCap, { ok: false, reason: 'limit' })
  const ipCap = await store.consume({ day, cookieId: 'cookie-b', ipHash: 'ip-a', kind: 'plan', nowMs: 26_000 })
  assert.deepEqual(ipCap, { ok: false, reason: 'limit' })

  for (let i = 0; i < 6; i += 1) {
    const result = await store.consume({ day, cookieId: 'cookie-n', ipHash: 'ip-n', kind: 'narration', nowMs: 40_000 + i * 6_000 })
    assert.equal(result.ok, true)
  }
  const narrationCap = await store.consume({ day, cookieId: 'cookie-n', ipHash: 'ip-other', kind: 'narration', nowMs: 90_000 })
  assert.deepEqual(narrationCap, { ok: false, reason: 'limit' })
})

test('site-wide caps stop the public study page for the Chicago day', async () => {
  const store = createMemoryStudyStore()
  const day = '2027-01-01'
  for (let i = 0; i < STUDY_SITE_PLAN_LIMIT; i += 1) {
    const result = await store.consume({
      day,
      cookieId: `cookie-${i}`,
      ipHash: `ip-${i}`,
      kind: 'plan',
      nowMs: 1_000 + i * 6_000,
    })
    assert.equal(result.ok, true)
  }
  const blocked = await store.consume({ day, cookieId: 'cookie-extra', ipHash: 'ip-extra', kind: 'plan', nowMs: 400_000 })
  assert.deepEqual(blocked, { ok: false, reason: 'limit' })

  for (let i = 0; i < STUDY_SITE_NARRATION_LIMIT; i += 1) {
    const result = await store.consume({
      day,
      cookieId: `nar-${i}`,
      ipHash: `nip-${i}`,
      kind: 'narration',
      nowMs: 500_000 + i * 6_000,
    })
    assert.equal(result.ok, true)
  }
  const narrationBlocked = await store.consume({
    day,
    cookieId: 'nar-extra',
    ipHash: 'nip-extra',
    kind: 'narration',
    nowMs: 2_000_000,
  })
  assert.deepEqual(narrationBlocked, { ok: false, reason: 'limit' })
})

test('burst protection allows one study request every 5 seconds per visitor', async () => {
  const store = createMemoryStudyStore()
  const first = await store.consume({ day: '2027-01-01', cookieId: 'cookie-z', ipHash: 'ip-z', kind: 'plan', nowMs: 10_000 })
  const burst = await store.consume({ day: '2027-01-01', cookieId: 'cookie-z', ipHash: 'ip-z', kind: 'narration', nowMs: 12_000 })
  const later = await store.consume({ day: '2027-01-01', cookieId: 'cookie-z', ipHash: 'ip-z', kind: 'narration', nowMs: 16_000 })
  assert.equal(first.ok, true)
  assert.deepEqual(burst, { ok: false, reason: 'burst' })
  assert.equal(later.ok, true)
})

test('the counter store fails closed when it is unavailable', async () => {
  setStudyStoreForTests(createUnavailableStudyStore())
  process.env.SUPABASE_SERVICE_ROLE_KEY = 'test-study-secret'
  try {
    const request = new Request('http://localhost/api/study/plan', {
      method: 'POST',
      headers: { origin: 'http://localhost', 'sec-fetch-site': 'same-origin', 'x-forwarded-for': '198.51.100.20' },
    })
    const quota = await consumeStudyQuota(request, 'plan')
    assert.deepEqual(quota.result, { ok: false, reason: 'unavailable' })
  } finally {
    setStudyStoreForTests(null)
  }
})

test('the public study routes reject cross-site posts and hide raw errors', async () => {
  setStudyStoreForTests(createMemoryStudyStore())
  process.env.SUPABASE_SERVICE_ROLE_KEY = 'test-study-secret'
  process.env.STUDY_PLAN_MOCK = '1'
  try {
    const cross = await handleStudyPlan(new Request('http://localhost/api/study/plan', {
      method: 'POST',
      headers: { origin: 'https://evil.example', 'sec-fetch-site': 'cross-site', 'content-type': 'application/json' },
      body: JSON.stringify({ topic: 'algebra' }),
    }))
    assert.equal(cross.status, 403)

    const ok = await handleStudyPlan(new Request('http://localhost/api/study/plan', {
      method: 'POST',
      headers: { origin: 'http://localhost', 'sec-fetch-site': 'same-origin', 'content-type': 'application/json', 'x-forwarded-for': '198.51.100.21' },
      body: JSON.stringify({ topic: 'algebra' }),
    }))
    assert.equal(ok.status, 200)
    const payload = await ok.json() as { plan?: { lessons?: unknown[] } }
    assert.equal(payload.plan?.lessons?.length, 3)

    setStudyStoreForTests(createUnavailableStudyStore())
    const closed = await handleStudyPlan(new Request('http://localhost/api/study/plan', {
      method: 'POST',
      headers: { origin: 'http://localhost', 'sec-fetch-site': 'same-origin', 'content-type': 'application/json', 'x-forwarded-for': '198.51.100.22' },
      body: JSON.stringify({ topic: 'algebra' }),
    }))
    assert.equal(closed.status, 429)
    assert.deepEqual(await closed.json(), { message: STUDY_LIMIT_MESSAGE })
  } finally {
    setStudyStoreForTests(null)
    delete process.env.STUDY_PLAN_MOCK
  }
})

test('a signed study cookie is required to trust a visitor id', () => {
  process.env.SUPABASE_SERVICE_ROLE_KEY = 'test-study-secret'
  const minted = mintStudyCookie('test-study-secret')
  assert.ok(minted)
  assert.equal(readStudyCookie(`allay_study_vid=${minted.value}`, 'test-study-secret'), minted.id)
  assert.equal(readStudyCookie(`allay_study_vid=${minted.id}.deadbeef`, 'test-study-secret'), null)
})

test('the study page stays public, quiet, and free of video or browser speech', () => {
  assert.equal(isPublicPath('/apps/study'), true)
  assert.equal(allowsSignedOut('/apps/study'), true)
  assert.equal(allowsSignedOut('/api/study/plan'), true)
  assert.equal(allowsSignedOut('/api/study/narrate'), true)
  assert.equal(allowsSignedOut('/apps/edit'), false)
  assert.equal(isQuietAllayPath('/apps/study'), true)
  const page = readFileSync(join(root, 'components/StudyPage.tsx'), 'utf8')
  const planRoute = readFileSync(join(root, 'lib/server/study-handler.ts'), 'utf8')
  const narrateRoute = readFileSync(join(root, 'app/api/study/narrate/route.ts'), 'utf8')
  const overlay = readFileSync(join(root, 'src/allay/AllayOverlay.tsx'), 'utf8')
  assert.equal(page.includes('speechSynthesis'), false)
  assert.equal(page.includes('gemini'), false)
  assert.equal(page.includes('/api/tts'), false)
  assert.match(page, /\/api\/study\/plan/)
  assert.match(page, /\/api\/study\/narrate/)
  assert.match(planRoute, /STUDY_LIMIT_MESSAGE/)
  assert.match(narrateRoute, /synthesize/)
  assert.equal(narrateRoute.includes('speechSynthesis'), false)
  assert.match(overlay, /pathname === "\/apps\/study"/)
  const migration = readFileSync(join(root, 'supabase/migrations/20270101060000_study_usage.sql'), 'utf8')
  assert.match(migration, /study_usage_consume/)
  assert.equal(migration.includes('list('), false)
})

test('OpenAI credit failures use the short-break message', async () => {
  const error = await generateStudyPlan('algebra', {
    apiKey: 'sk-test',
    fetchImpl: async () => new Response(JSON.stringify({ error: { code: 'insufficient_quota', message: 'You exceeded your current quota' } }), { status: 429 }),
  }).then(() => null, (reason) => reason)
  assert.equal(error?.code, 'insufficient_quota')
  const { isNoCreditError } = await import('../lib/study.ts')
  assert.equal(isNoCreditError(error), true)
  assert.equal(STUDY_BREAK_MESSAGE.includes('short break'), true)
})

test('narration rejects a cross-site caller', async () => {
  const response = await handleStudyNarration(new Request('http://localhost/api/study/narrate', {
    method: 'POST',
    headers: { origin: 'https://evil.example', 'sec-fetch-site': 'cross-site', 'content-type': 'application/json' },
    body: JSON.stringify({ text: 'Hello lesson' }),
  }), async () => new ArrayBuffer(32))
  assert.equal(response.status, 403)
})
