import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import test from 'node:test'
import {
  APP_STORE_TITLE,
  MARKETS_URL,
  MARKETS_WHAT_IT_DOES,
  STORE_APPS,
  STORE_COUNT_LINE,
  STORE_TABS,
  STORE_TOPICS,
  STUDY_PAGE_PATH,
  WORKDAY_SIM_URL,
  storeAppBySlug,
  storeKnowledgeText,
} from '../lib/app-store.ts'
import { ALLAY_GUEST_HELP_SYSTEM, ALLAY_HELP_SYSTEM } from '../lib/allay-help.ts'
import { allowsSignedOut, isAppStorePath, isPublicPath, isQuietAllayPath, isStudyPublicPath } from '../lib/public-routes.ts'
import { filterStoreApps, readStoreTheme, rememberRecent, toggleFavorite, writeStoreTheme } from '../lib/store-prefs.ts'

const root = join(import.meta.dirname, '..')

function memoryStorage(initial: Record<string, string> = {}) {
  const data = { ...initial }
  return {
    getItem(key: string) { return data[key] ?? null },
    setItem(key: string, value: string) { data[key] = value },
  }
}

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
  assert.deepEqual(STORE_TABS, ['Home', 'Business', 'Training & Sims', 'Health & Style', 'Learning', 'Money'])
  assert.deepEqual(STORE_TOPICS, ['Business', 'Training & Sims', 'Health & Style', 'Learning', 'Money'])
  assert.equal(STORE_APPS.some((app) => /stylist/i.test(app.name)), false)
  const workday = STORE_APPS.find((app) => app.name === 'Workday Simulation')
  const study = STORE_APPS.find((app) => app.name === 'AI Study Video Generator')
  assert.equal(workday?.tagline, 'A day in the workplace')
  assert.equal(workday?.href, WORKDAY_SIM_URL)
  assert.equal(workday?.topic, 'Training & Sims')
  assert.equal(study?.href, STUDY_PAGE_PATH)
  assert.equal(study?.topic, 'Learning')
  assert.equal(STORE_APPS.find((app) => app.name === 'Allay Talk')?.topic, 'Learning')
  assert.equal(STORE_APPS.find((app) => app.name === 'Allay Fitness Trainer')?.topic, 'Health & Style')
  assert.equal(STORE_APPS.find((app) => app.name === 'Allay Business Dashboard')?.href, '/dashboard/demo')
  assert.equal(STORE_APPS.some((app) => app.note === 'Sign in required'), false)
  const workforce = STORE_APPS.find((app) => app.name === 'Allay Workforce')
  const talk = STORE_APPS.find((app) => app.name === 'Allay Talk')
  const fitness = STORE_APPS.find((app) => app.name === 'Allay Fitness Trainer')
  assert.equal(STORE_APPS.some((app) => app.name === 'Allay Monitor'), false)
  assert.equal(workforce?.tagline, 'Run your entire workforce with Allay')
  assert.equal(workforce?.description, 'Time clocks, scheduling, time off, PTO, benefits, policies, inventory and equipment maintenance in one place, with Allay handling the busywork. She catches problems before they cost you, drafts what needs approving, and answers your team\'s questions.')
  assert.deepEqual(workforce?.whatItDoes, [
    'AI HR: time clock, schedules, time off, PTO, benefits and policies in one place',
    'AI Logistics: inventory tracking with drafted reorders',
    'AI Predictive Maintenance: warns before equipment breaks down',
  ])
  assert.equal(workforce?.href, 'https://allay-monitor.vercel.app')
  assert.equal(talk?.tagline, 'Learn a language with Allay')
  assert.equal(talk?.href, 'https://allay-talk.vercel.app')
  assert.equal(fitness?.href, 'https://allay-fitness-coach.vercel.app')
  const markets = STORE_APPS.find((app) => app.name === 'Allay Markets')
  assert.equal(markets?.tagline, 'Ten AI traders, one Allay')
  assert.equal(markets?.href, MARKETS_URL)
  assert.equal(markets?.topic, 'Money')
  assert.equal(markets?.color, '#14b8a6')
  assert.equal(markets?.description, 'Watch ten AI agents trade live stock and crypto prices with practice money. Allay runs the team, ranks who\'s winning and gives you a spoken recap of the day. Practice mode only. Not financial advice.')
  assert.deepEqual(markets?.whatItDoes, [...MARKETS_WHAT_IT_DOES])
  assert.equal(storeAppBySlug('markets')?.slug, 'markets')
  assert.equal(STORE_APPS.find((app) => app.slug === 'property')?.tagline, 'All residential needs, one easy tap')
  assert.equal(new Set(STORE_APPS.map((app) => app.slug)).size, 10)
  assert.equal(new Set(STORE_APPS.map((app) => app.icon)).size, 10)
  const commercialSlugs = ['talk', 'fitness', 'markets', 'receptionist', 'auto-service', 'workday', 'property', 'business-dashboard', 'workforce']
  for (const app of STORE_APPS) {
    assert.equal(app.previewPoster.endsWith('.mp4'), false)
    assert.equal(app.clip.endsWith('.gif'), false)
    assert.equal(readFileSync(join(root, 'public', app.previewPoster)).byteLength > 1000, true)
    if (commercialSlugs.includes(app.slug)) {
      assert.equal(typeof app.previewClip, 'string')
      assert.equal(app.previewClip?.endsWith('.mp4'), true)
      assert.equal(readFileSync(join(root, 'public', app.previewClip!)).byteLength > 1000, true)
    } else {
      assert.equal(app.previewClip, undefined)
    }
  }
  assert.equal(STORE_APPS.some((app) => app.previewPoster.includes('/store/clips/')), false)
  const knowledge = storeKnowledgeText()
  assert.match(knowledge, /All residential needs, one easy tap/)
  assert.match(knowledge, /Ten AI traders, one Allay/)
  assert.match(knowledge, /Practice mode only\. Not financial advice\./)
  assert.match(ALLAY_HELP_SYSTEM, /Allay Markets/)
  assert.match(ALLAY_GUEST_HELP_SYSTEM, /Ten AI traders, one Allay/)
})

test('store search, favorites, recent apps, and theme stay on the device', () => {
  assert.equal(filterStoreApps('benefits', 'Home').map((app) => app.slug).join(','), 'workforce')
  assert.equal(filterStoreApps('', 'Health & Style').map((app) => app.name).join(','), 'Allay Fitness Trainer')
  assert.equal(filterStoreApps('study', 'Learning').map((app) => app.slug).join(','), 'study')
  assert.equal(filterStoreApps('', 'Money').map((app) => app.slug).join(','), 'markets')
  assert.equal(filterStoreApps('', 'Business').map((app) => app.slug).join(','), 'business-dashboard,receptionist,property,auto-service,workforce')
  const storage = memoryStorage()
  assert.equal(readStoreTheme(storage), 'bright')
  writeStoreTheme('dark', storage)
  assert.equal(readStoreTheme(storage), 'dark')
  assert.deepEqual(toggleFavorite('talk', storage), ['talk'])
  assert.deepEqual(toggleFavorite('talk', storage), [])
  assert.deepEqual(rememberRecent('fitness', storage), ['fitness'])
  assert.deepEqual(rememberRecent('talk', storage), ['talk', 'fitness'])
})

test('the app store page is public, static, and free of paid voice calls', () => {
  assert.equal(isAppStorePath('/apps'), true)
  assert.equal(isPublicPath('/apps'), true)
  assert.equal(allowsSignedOut('/apps'), true)
  assert.equal(allowsSignedOut('/apps/appearance'), true)
  assert.equal(allowsSignedOut('/apps/app/workforce'), true)
  assert.equal(allowsSignedOut('/apps/app/markets'), true)
  assert.equal(allowsSignedOut('/store/property/property.mp4'), true)
  assert.equal(allowsSignedOut('/store/talk/talk.mp4'), true)
  assert.equal(allowsSignedOut('/store/workforce/workforce.mp4'), true)
  assert.equal(allowsSignedOut('/clients'), false)
  assert.equal(isQuietAllayPath('/apps/app/talk'), true)
  assert.equal(isStudyPublicPath('/apps/study'), true)
  assert.equal(allowsSignedOut('/apps/study'), true)
  assert.equal(isAppStorePath('/apps/edit'), false)
  assert.equal(isPublicPath('/apps/edit'), false)
  const page = readFileSync(join(root, 'app/apps/page.tsx'), 'utf8')
  const store = readFileSync(join(root, 'components/AppStore.tsx'), 'utf8')
  const open = readFileSync(join(root, 'components/StoreOpenLink.tsx'), 'utf8')
  const home = readFileSync(join(root, 'components/PublicHome.tsx'), 'utf8')
  const shell = readFileSync(join(root, 'components/AppShell.tsx'), 'utf8')
  const links = readFileSync(join(root, 'components/QuickLinks.tsx'), 'utf8')
  const overlay = readFileSync(join(root, 'src/allay/AllayOverlay.tsx'), 'utf8')
  const layout = readFileSync(join(root, 'app/layout.tsx'), 'utf8')
  const settings = readFileSync(join(root, 'app/settings/page.tsx'), 'utf8')
  const css = readFileSync(join(root, 'app/store.css'), 'utf8')
  assert.match(page, /index: true/)
  assert.equal(page.includes('noindex'), false)
  assert.equal(page.includes("'use client'"), false)
  assert.equal(store.includes('fetch('), false)
  assert.equal(store.includes('/api/tts'), false)
  assert.equal(store.includes('speechSynthesis'), false)
  assert.equal(store.includes('<video'), false)
  const tilePreview = readFileSync(join(root, 'components/StorePreview.tsx'), 'utf8')
  const detailPreview = readFileSync(join(root, 'components/StoreDetailPreview.tsx'), 'utf8')
  assert.match(tilePreview, /<video/)
  assert.match(tilePreview, /muted/)
  assert.match(tilePreview, /playsInline/)
  assert.match(tilePreview, /preload="none"/)
  assert.equal(tilePreview.includes('autoPlay'), false)
  assert.match(detailPreview, /<video/)
  assert.match(detailPreview, /muted/)
  assert.match(detailPreview, /playsInline/)
  assert.match(detailPreview, /preload="metadata"/)
  assert.match(detailPreview, /Play/)
  assert.match(detailPreview, /Unmute/)
  assert.equal(detailPreview.includes('autoPlay'), false)
  assert.equal(readFileSync(join(root, 'components/AppStoreDetail.tsx'), 'utf8').includes('.gif'), false)
  assert.match(open, /rel="noopener"/)
  assert.match(open, /target="_blank"/)
  assert.match(store, /PublicFooter/)
  assert.match(store, /STORE_COUNT_LINE/)
  assert.match(store, /Search apps/)
  assert.match(store, /Recently used/)
  assert.match(store, /Favorites/)
  assert.match(store, /See all/)
  assert.match(readFileSync(join(root, 'lib/app-store.ts'), 'utf8'), /Training & Sims/)
  assert.match(readFileSync(join(root, 'components/StoreIcon.tsx'), 'utf8'), /borderRadius: 0/)
  assert.match(layout, /STORE_THEME_BOOTSTRAP/)
  assert.match(settings, /\/settings\/appearance/)
  assert.match(css, /prefers-reduced-motion/)
  assert.match(css, /--store-orb-glow/)
  assert.match(css, /drop-shadow\(0 0 18px var\(--store-orb-glow/)
  assert.equal(css.includes('box-shadow: 0 0 28px 8px var(--store-orb-glow'), false)
  assert.match(css, /:focus-visible/)
  assert.match(css, /border-radius: 50%/)
  const demo = readFileSync(join(root, 'lib/guest-demo.ts'), 'utf8')
  assert.equal(/Priya Shah|Luis Ortega|Maya Chen|Maren Holt|Avery Chen/.test(demo), false)
  assert.match(demo, /Sample Client/)
  assert.match(demo, /Jane Demo/)
  assert.match(demo, /Demo Tech A/)
  assert.match(css, /store-snap-row/)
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
