import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import test from 'node:test'
import { allowPaid, isCrossSite, rejectCrossSite, resetAllayRateLimitForTests } from '../lib/server/allay-guard.ts'
import { idleShouldEnd } from '../src/allay/conversation.ts'

const root = join(import.meta.dirname, '..')

test('Allay paid routes enforce Origin and a per-IP rate limit', () => {
  resetAllayRateLimitForTests()
  const same = new Request('http://localhost/api/tts', {
    method: 'POST',
    headers: { origin: 'http://localhost', 'sec-fetch-site': 'same-origin', 'x-forwarded-for': '198.51.100.8' },
  })
  const cross = new Request('http://localhost/api/realtime/session', {
    method: 'POST',
    headers: { origin: 'https://evil.example', 'sec-fetch-site': 'cross-site' },
  })
  assert.equal(isCrossSite(same), false)
  assert.equal(rejectCrossSite(cross)?.status, 403)
  for (let i = 0; i < 16; i += 1) assert.equal(allowPaid(same, 'realtime'), true)
  assert.equal(allowPaid(same, 'realtime'), false)
})

test('Allay does not request speech on page load', () => {
  const overlay = readFileSync(join(root, 'src/allay/AllayOverlay.tsx'), 'utf8')
  const host = readFileSync(join(root, 'components/Allay.tsx'), 'utf8')
  assert.equal(overlay.includes('void loadVoiceMode().then(() => preloadGreeting())'), false)
  assert.match(overlay, /if \(window\.location\.pathname !== "\/apps" && window\.location\.pathname !== "\/apps\/study" && window\.location\.pathname !== "\/apps\/appearance" && !window\.location\.pathname\.startsWith\("\/apps\/app\/"\)\) void loadVoiceMode\(\);/)
  assert.match(overlay, /demoPage/)
  assert.match(overlay, /if \(!open\) void startConversation\(\)/)
  assert.equal(host.includes('/api/tts'), false)
})

test('a page gesture only unlocks audio and does not fetch greeting speech', () => {
  const overlay = readFileSync(join(root, 'src/allay/AllayOverlay.tsx'), 'utf8')
  const unlock = overlay.slice(overlay.indexOf('const unlock = () => {'), overlay.indexOf('window.addEventListener("pointerdown", unlock)'))
  assert.match(unlock, /unlockAllayAudio\(\)/)
  assert.equal(unlock.includes('preloadGreeting'), false)
  assert.match(overlay, /if \(!open\) void startConversation\(\)/)
  assert.match(overlay, /preloadGreeting\(\)/)
})

test('a spoken reply shows its text instead of staying on getting ready', () => {
  const overlay = readFileSync(join(root, 'src/allay/AllayOverlay.tsx'), 'utf8')
  assert.match(overlay, /function showSpokenReply\(text: string\)/)
  assert.match(overlay, /setStatus\(text\)/)
  assert.match(overlay, /setNotice\("Speaking…"\)/)
  assert.equal(overlay.includes('setStatus(VOICE_READY_NOTICE)'), false)
  assert.equal(overlay.includes('setNotice(VOICE_READY_NOTICE)'), false)
})

test('unlocking audio does not reset speech that is already playing', () => {
  const audio = readFileSync(join(root, 'src/allay/audioSession.ts'), 'utf8')
  const overlay = readFileSync(join(root, 'src/allay/AllayOverlay.tsx'), 'utf8')
  assert.match(audio, /function speechIsPlaying\(\)/)
  assert.match(audio, /if \(unlocked \|\| speechIsPlaying\(\) \|\| greetingSpeechIsPlaying\(\)\)/)
  assert.match(audio, /greetingSpeechIsPlaying\(\)/)
  assert.match(overlay, /stopSpeechForNewQuestion/)
  const historyClick = overlay.slice(overlay.indexOf('allay-history-toggle'), overlay.indexOf('allay-history-toggle') + 180)
  assert.equal(historyClick.includes('stopAllayPlayback'), false)
  assert.equal(historyClick.includes('stopDecodedGreeting'), false)
  assert.equal(historyClick.includes('stopSpeechForNewQuestion'), false)
})

test('phone layout keeps the orb in the corner and does not narrow the body', () => {
  const css = readFileSync(join(root, 'src/allay/allay.css'), 'utf8')
  assert.equal(css.includes('body:has(.allay-core-orb) {\n    padding-right: 72px;'), false)
  assert.match(css, /body:has\(\.allay-core-orb\) header/)
  assert.match(css, /top: max\(8px, env\(safe-area-inset-top\)\)/)
  assert.match(css, /left: calc\(100% - 64px\)/)
  assert.match(css, /width: 56px/)
  assert.match(css, /height: 56px/)
  assert.match(css, /top: 6px/)
  assert.match(css, /left: calc\(100% - 132px\)/)
  assert.match(css, /width: 120px/)
  assert.match(css, /height: 120px/)
})

test('the inactivity timer pauses while Allay is speaking', () => {
  const overlay = readFileSync(join(root, 'src/allay/AllayOverlay.tsx'), 'utf8')
  assert.equal(idleShouldEnd(0, 40_000, true), false)
  assert.equal(idleShouldEnd(0, 40_000, false), true)
  assert.equal(idleShouldEnd(20_000, 40_000, false), false)
  assert.match(overlay, /idleShouldEnd\(lastActivity\.current, Date\.now\(\), speakingRef\.current, idleMs\)/)
  assert.match(overlay, /function finishSpeaking\(\)/)
  assert.match(overlay, /touchActivity\(\)/)
})

test('a long phone reply stays below the orb', () => {
  const css = readFileSync(join(root, 'src/allay/allay.css'), 'utf8')
  assert.match(css, /\.allay-greeting:not\(\.is-history-open\)/)
  assert.match(css, /34% - min\(82vw, 56vh\) \/ 2/)
  assert.match(css, /overflow-y: auto/)
  assert.match(css, /top: max\(8px, env\(safe-area-inset-top\)\)/)
  assert.match(css, /width: 56px/)
  assert.match(css, /height: 56px/)
})

test('open history hides the duplicate reply caption', () => {
  const css = readFileSync(join(root, 'src/allay/allay.css'), 'utf8')
  const overlay = readFileSync(join(root, 'src/allay/AllayOverlay.tsx'), 'utf8')
  assert.match(overlay, /historyOpen \? null : <strong>\{caption\}<\/strong>/)
  assert.match(overlay, /historyOpen \? "allay-greeting is-history-open"/)
  assert.equal(css.includes('bottom: calc(168px + 22vh + 16px)'), false)
  assert.equal(css.includes('max-height: 18vh'), false)
  assert.match(css, /\.allay-greeting\.is-history-open \{\n  bottom: 108px;/)
})
