import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import test from 'node:test'
import { APP_STORE_TITLE, STORE_APPS, STUDY_PAGE_PATH, WORKDAY_SIM_URL } from '../lib/app-store.ts'
import { allowsSignedOut, isAppStorePath, isPublicPath, isStudyPublicPath } from '../lib/public-routes.ts'

const root = join(import.meta.dirname, '..')

test('the public app store lists nine free apps that a signed-out visitor can open', () => {
  assert.equal(APP_STORE_TITLE, 'ALLAYABODE AI App Store')
  assert.equal(STORE_APPS.length, 9)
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
  assert.equal(workforce?.tagline, 'Warehouse predictive maintenance')
  assert.equal(workforce?.href, 'https://allay-monitor.vercel.app')
  assert.equal(workforce?.color, '#f59e0b')
  assert.equal(workforce?.icon, 'mark')
  assert.equal(workforce?.description, 'One AI assistant for every department. Allay warns you before machines break down, tracks inventory and drafts reorders when stock runs low, lets employees clock in and out and request time off, tracks vacation and PTO, keeps policies and safety procedures signed off, and keeps health and 401(k) info up to date.')
  assert.equal(talk?.tagline, 'Talk with Allay')
  assert.equal(talk?.href, 'https://allay-talk.vercel.app')
  assert.equal(talk?.description, 'Learn a new language by talking with Allay. Pick your language and level, follow short lessons on everyday topics, and practice out loud while Allay listens, corrects your pronunciation and tracks your progress.')
  assert.equal(fitness?.tagline, 'Your personal AI trainer')
  assert.equal(fitness?.href, 'https://allay-fitness-coach.vercel.app')
  assert.equal(fitness?.description, 'Your personal AI trainer and meal planner. Allay builds your workouts with exercise clips, plans meals around how you really eat (takeout and work meals included), makes your grocery list, and checks in to keep you on track.')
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
  assert.match(store, /Nine free apps from Allay Abode LLC/)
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
