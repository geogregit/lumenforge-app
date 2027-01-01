import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import test from 'node:test'
import { APP_STORE_TITLE, MARKETS_URL, MARKETS_WHAT_IT_DOES, STORE_APPS, STORE_COUNT_LINE, STUDY_PAGE_PATH, WORKDAY_SIM_URL, storeKnowledgeText } from '../lib/app-store.ts'
import { ALLAY_GUEST_HELP_SYSTEM, ALLAY_HELP_SYSTEM } from '../lib/allay-help.ts'
import { allowsSignedOut, isAppStorePath, isPublicPath, isStudyPublicPath } from '../lib/public-routes.ts'

const root = join(import.meta.dirname, '..')

test('the public app store lists ten free apps that a signed-out visitor can open', () => {
  assert.equal(APP_STORE_TITLE, 'ALLAYABODE AI App Store')
  assert.equal(STORE_COUNT_LINE, 'Ten free apps from Allay Abode LLC')
  assert.equal(STORE_APPS.length, 10)
  assert.deepEqual(STORE_APPS.map((app) => app.name), [
    'Allay Business Dashboard',
    'Allay Receptionist',
    'Allay Property',
    'Allay Auto Service',
    'Allay Workforce',
    'Allay Talk',
    'Allay Fitness Trainer',
    'Workday Simulation',
    'AI Study Video Generator',
    'Allay Markets',
  ])
  const workday = STORE_APPS.find((app) => app.name === 'Workday Simulation')
  const study = STORE_APPS.find((app) => app.name === 'AI Study Video Generator')
  assert.equal(workday?.tagline, 'A day in the workplace')
  assert.equal(workday?.description, 'Interactive live-action "day in the workplace" shift simulator where you walk through a role\'s workday, make on-the-job decisions, and see the outcomes.')
  assert.equal(workday?.color, '#818cf8')
  assert.equal(workday?.icon, 'briefcase')
  assert.equal(workday?.note, undefined)
  assert.equal(workday?.href, WORKDAY_SIM_URL)
  assert.equal(workday?.category, 'Learning')
  assert.equal(study?.tagline, 'Narrated study lessons')
  assert.equal(study?.description, 'Turn any topic, certification, or interview prep goal into a structured AI study plan with narrated visual lessons.')
  assert.equal(study?.color, '#c084fc')
  assert.equal(study?.icon, 'video')
  assert.equal(study?.note, undefined)
  assert.equal(study?.href, STUDY_PAGE_PATH)
  assert.equal(STORE_APPS.find((app) => app.name === 'Allay Business Dashboard')?.icon, 'grid')
  assert.equal(STORE_APPS.find((app) => app.name === 'Allay Business Dashboard')?.href, '/dashboard/demo')
  assert.equal(STORE_APPS.find((app) => app.name === 'Allay Business Dashboard')?.name, 'Allay Business Dashboard')
  assert.equal(STORE_APPS.find((app) => app.name === 'Allay Business Dashboard')?.tagline, "Your team's command center, powered by Allay")
  assert.equal(STORE_APPS.find((app) => app.name === 'Allay Business Dashboard')?.color, '#22d3ee')
  assert.equal(STORE_APPS.some((app) => app.note === 'Sign in required'), false)
  const workforce = STORE_APPS.find((app) => app.name === 'Allay Workforce')
  const talk = STORE_APPS.find((app) => app.name === 'Allay Talk')
  const fitness = STORE_APPS.find((app) => app.name === 'Allay Fitness Trainer')
  assert.equal(STORE_APPS.some((app) => app.name === 'Allay Monitor'), false)
  assert.equal(workforce?.tagline, 'Run your entire workforce with Allay')
  assert.equal(workforce?.href, 'https://allay-monitor.vercel.app')
  assert.equal(workforce?.color, '#f59e0b')
  assert.equal(workforce?.icon, 'mark')
  assert.equal(workforce?.description, 'Time clocks, scheduling, time off, PTO, benefits, policies, inventory and equipment maintenance in one place, with Allay handling the busywork. She catches problems before they cost you, drafts what needs approving, and answers your team\'s questions.')
  assert.equal(talk?.tagline, 'Learn a language with Allay')
  assert.equal(talk?.href, 'https://allay-talk.vercel.app')
  assert.equal(talk?.description, 'Learn a new language by talking with Allay. Pick your language and level, follow short lessons on everyday topics, and practice out loud while Allay listens, corrects your pronunciation and tracks your progress.')
  assert.equal(fitness?.tagline, 'Your personal AI trainer')
  assert.equal(fitness?.href, 'https://allay-fitness-coach.vercel.app')
  assert.equal(fitness?.description, 'Your personal AI trainer and meal planner. Allay builds your workouts with exercise clips, plans meals around how you really eat (takeout and work meals included), makes your grocery list, and checks in to keep you on track.')
  const markets = STORE_APPS.find((app) => app.name === 'Allay Markets')
  assert.equal(markets?.tagline, 'Ten AI traders, one Allay')
  assert.equal(markets?.href, MARKETS_URL)
  assert.equal(markets?.category, 'Learning')
  assert.equal(markets?.color, '#14b8a6')
  assert.equal(markets?.icon, 'mark')
  assert.equal(markets?.description, 'Watch ten AI agents trade live stock and crypto prices with practice money. Allay runs the team, ranks who\'s winning and gives you a spoken recap of the day. Practice mode only. Not financial advice.')
  assert.deepEqual(markets?.whatItDoes, [...MARKETS_WHAT_IT_DOES])
  assert.equal(markets?.screenshots?.length, 6)
  for (const src of markets?.screenshots ?? []) {
    assert.equal(readFileSync(join(root, 'public', src)).byteLength > 1000, true)
  }
  const knowledge = storeKnowledgeText()
  assert.match(knowledge, /Ten AI traders, one Allay/)
  assert.match(knowledge, /Practice mode only\. Not financial advice\./)
  assert.match(knowledge, /Showcase mode at 200x speed/)
  assert.match(ALLAY_HELP_SYSTEM, /Allay Markets/)
  assert.match(ALLAY_GUEST_HELP_SYSTEM, /Ten AI traders, one Allay/)
  const realtime = readFileSync(join(root, 'lib/server/allay-realtime.ts'), 'utf8')
  assert.match(realtime, /storeKnowledgeText/)
})

test('the app store page is public, static, and free of paid voice calls', () => {
  assert.equal(isAppStorePath('/apps'), true)
  assert.equal(isPublicPath('/apps'), true)
  assert.equal(allowsSignedOut('/apps'), true)
  assert.equal(isStudyPublicPath('/apps/study'), true)
  assert.equal(allowsSignedOut('/apps/study'), true)
  assert.equal(isAppStorePath('/apps/edit'), false)
  assert.equal(isPublicPath('/apps/edit'), false)
  const page = readFileSync(join(root, 'app/apps/page.tsx'), 'utf8')
  const store = readFileSync(join(root, 'components/AppStore.tsx'), 'utf8')
  const home = readFileSync(join(root, 'components/PublicHome.tsx'), 'utf8')
  const shell = readFileSync(join(root, 'components/AppShell.tsx'), 'utf8')
  const links = readFileSync(join(root, 'components/QuickLinks.tsx'), 'utf8')
  const overlay = readFileSync(join(root, 'src/allay/AllayOverlay.tsx'), 'utf8')
  assert.match(page, /index: true/)
  assert.equal(page.includes('noindex'), false)
  assert.equal(page.includes("'use client'"), false)
  assert.equal(store.includes('fetch('), false)
  assert.equal(store.includes('/api/tts'), false)
  assert.equal(store.includes('speechSynthesis'), false)
  assert.match(store, /rel="noopener"/)
  assert.match(store, /target="_blank"/)
  assert.match(store, /PublicFooter/)
  assert.match(store, /STORE_COUNT_LINE/)
  assert.match(store, /What it does/)
  assert.match(page, /STORE_COUNT_LINE/)
  const allay = readFileSync(join(root, 'components/Allay.tsx'), 'utf8')
  assert.match(allay, /storeKnowledgeText/)
  assert.match(store, /borderRadius: 0/)
  assert.match(home, /href="\/apps"/)
  assert.match(shell, /href="\/apps\/edit"/)
  assert.equal(shell.includes('href="/apps"'), false)
  assert.match(links, /href="\/apps\/edit"/)
  assert.match(overlay, /!appStorePage \?/)
  assert.match(overlay, /if \(appStorePage\) return/)
  const privacy = readFileSync(join(root, 'app/privacy/page.tsx'), 'utf8')
  const terms = readFileSync(join(root, 'app/terms/page.tsx'), 'utf8')
  const sms = readFileSync(join(root, 'app/sms-consent/page.tsx'), 'utf8')
  assert.equal(privacy.includes('App Store'), false)
  assert.equal(terms.includes('App Store'), false)
  assert.equal(sms.includes('App Store'), false)
})
