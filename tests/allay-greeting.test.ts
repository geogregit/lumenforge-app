import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import test from 'node:test'
import {
  ALLAY_GREETING_SESSION_KEY,
  buildTourSteps,
  clearGreetingSeen,
  greetingText,
  hasSeenGreeting,
  markGreetingSeen,
} from '../lib/allay-tour.ts'

const root = join(import.meta.dirname, '..')

function memoryStorage(initial: Record<string, string> = {}) {
  const data = { ...initial }
  return {
    getItem(key: string) { return data[key] ?? null },
    setItem(key: string, value: string) { data[key] = value },
    removeItem(key: string) { delete data[key] },
  }
}

test('the greeting uses one spoken line and never a name variant', () => {
  const line = "Hi, I'm Allay, your assistant. Shall I show you what I can do?"
  assert.equal(greetingText('George Green'), line)
  assert.equal(greetingText(''), line)
  assert.equal(greetingText(null), line)
})

test('the greeting shows once per browser session and can be replayed', () => {
  const storage = memoryStorage()
  assert.equal(hasSeenGreeting(storage), false)
  markGreetingSeen(storage)
  assert.equal(storage.getItem(ALLAY_GREETING_SESSION_KEY), '1')
  assert.equal(hasSeenGreeting(storage), true)
  clearGreetingSeen(storage)
  assert.equal(hasSeenGreeting(storage), false)
})

test('the tour only includes dashboard features that exist', () => {
  const steps = buildTourSteps({
    modules: ['booking', 'clients', 'routes'],
    categories: [
      { id: 'email', name: 'Email' },
      { id: 'chat', name: 'Chat' },
    ],
    apps: [
      { name: 'Outlook', href: 'https://outlook.office.com/mail/', category_id: 'email' },
      { name: 'Microsoft Teams', href: 'https://teams.microsoft.com/', category_id: 'chat' },
    ],
  })
  assert.deepEqual(steps.map((step) => step.id), ['dashboard', 'email', 'calendar', 'clients', 'chat', 'routes', 'allay'])
  assert.equal(steps.some((step) => /accounting|payroll|hr|crm|project/i.test(step.title)), false)
})

test('skip, blank tap, and replay are wired on the signed-in greeting', () => {
  const greeting = readFileSync(join(root, 'components/AllayGreeting.tsx'), 'utf8')
  const firstRun = readFileSync(join(root, 'components/FirstRun.tsx'), 'utf8')
  const help = readFileSync(join(root, 'app/help/page.tsx'), 'utf8')
  const settings = readFileSync(join(root, 'app/settings/page.tsx'), 'utf8')
  assert.match(greeting, /Take the tour/)
  assert.match(greeting, /Skip/)
  assert.match(greeting, /onBlankTap/)
  assert.match(greeting, /playGreetingSpeech\(greeting\)/)
  assert.match(greeting, /void speakGreeting\(\)/)
  assert.match(greeting, /function onBlankTap\(\) \{\s*dismissGreeting\(\)/)
  assert.match(greeting, /cancelGreetingSpeech\(\)/)
  assert.match(greeting, /unlockGreetingAudio\(\)/)
  assert.match(greeting, /waitForGreetingSpeechEnd\(\)/)
  assert.match(greeting, /onClick=\{\(\) => \{ void onTakeTour\(\) \}\}>Take the tour/)
  assert.equal(greeting.includes('if (!spoken)'), false)
  assert.match(greeting, /aria-label=\{phase === 'greeting' \? greeting : current\.title\}/)
  assert.match(greeting, /role="dialog"/)
  assert.match(greeting, /data-testid="allay-greeting-caption">\{greeting\}<\/p>/)
  assert.equal(greeting.includes('Tap once to hear Allay'), false)
  assert.equal(greeting.includes('Tap a blank area to skip'), false)
  assert.equal(greeting.includes('speechSynthesis'), false)
  const css = readFileSync(join(root, 'src/allay/allay.css'), 'utf8')
  assert.match(css, /\.allay-greeting-caption[\s\S]*background:\s*transparent/)
  assert.match(css, /\.allay-greeting-caption[\s\S]*border:\s*0/)
  assert.match(firstRun, /hasSeenGreeting/)
  assert.match(firstRun, /markGreetingSeen/)
  assert.match(firstRun, /clearGreetingSeen/)
  assert.match(help, /Replay the tour/)
  assert.match(settings, /Replay the tour/)
})

test('a failing greeting audio play does not throw out of the speech helper', async () => {
  const speech = readFileSync(join(root, 'lib/client/greetingSpeech.ts'), 'utf8')
  const greeting = readFileSync(join(root, 'components/AllayGreeting.tsx'), 'utf8')
  assert.match(speech, /fetch\('\/api\/tts'/)
  assert.match(speech, /new Audio\(/)
  assert.match(speech, /audio\.play\(\)/)
  assert.match(speech, /AudioContext/)
  assert.match(speech, /GREETING_RESUME_TIMEOUT_MS = 300/)
  assert.match(speech, /AbortController/)
  assert.match(speech, /greetingGeneration/)
  assert.match(speech, /cancelGreetingSpeech/)
  assert.match(speech, /catch \(error\)/)
  assert.equal(speech.includes('await unlockGreetingAudio()'), false)
  assert.equal(speech.includes('speechSynthesis'), false)
  assert.match(greeting, /playGreetingSpeech/)
  assert.match(greeting, /catch \(error\)/)
  const audio = readFileSync(join(root, 'src/allay/audioSession.ts'), 'utf8')
  assert.match(audio, /AudioContext creation failed/)
  assert.match(audio, /if \(!running\) return false/)
  assert.match(greeting, /allay-greeting-overlay is-greeting/)
  assert.match(greeting, /allay-greeting-overlay is-tour/)
  assert.match(greeting, /allay-tour-spotlight/)
  const css = readFileSync(join(root, 'src/allay/allay.css'), 'utf8')
  assert.match(css, /\.allay-greeting-overlay\.is-greeting[\s\S]*background:\s*#040811/)
  assert.match(css, /\.allay-greeting-overlay \{[\s\S]*background:\s*transparent/)
  assert.match(css, /\.allay-tour-spotlight[\s\S]*rgba\(4, 8, 17, 0\.65\)/)
  assert.match(css, /\.allay-core-orb\.mode-corner[\s\S]*z-index:\s*90/)
  assert.match(css, /body\[data-allay-greeting="fullscreen"\] \.allay-core-orb\.mode-corner[\s\S]*visibility:\s*hidden/)
  assert.match(css, /\.allay-greeting-orb[\s\S]*min\(82vw, 58vh, 620px\)/)
  assert.match(css, /backdrop-filter:\s*blur\(20px\)/)

  const originalFetch = globalThis.fetch
  const originalAudio = globalThis.Audio
  const originalAudioContext = globalThis.AudioContext
  const originalWindow = globalThis.window
  const originalWarn = console.warn
  if (typeof globalThis.window === 'undefined') {
    // Node test runner has no window; the helper only plays audio in a browser.
    Object.defineProperty(globalThis, 'window', { value: globalThis, configurable: true })
  }
  const warnings: unknown[] = []
  console.warn = (...args: unknown[]) => { warnings.push(args) }
  globalThis.fetch = (async (input: RequestInfo | URL) => {
    const url = String(input)
    if (url.includes('/api/health')) {
      return new Response(JSON.stringify({ openaiVoice: true, browserVoice: false }), { headers: { 'content-type': 'application/json' } })
    }
    return new Response(new Uint8Array(32), { status: 200, headers: { 'content-type': 'audio/mpeg' } })
  }) as typeof fetch
  globalThis.AudioContext = class {
    state = 'suspended'
    resume() { return Promise.reject(new Error('Failed to start the audio device')) }
    close() { return Promise.resolve() }
  } as unknown as typeof AudioContext
  globalThis.Audio = class {
    preload = ''
    src = ''
    paused = true
    ended = false
    setAttribute() {}
    removeAttribute() {}
    addEventListener() {}
    removeEventListener() {}
    load() {}
    pause() { this.paused = true }
    play() { return Promise.reject(new Error('audio device failed')) }
  } as unknown as typeof Audio
  try {
    const { playGreetingSpeech, resetGreetingSpeechGate } = await import('../lib/client/greetingSpeech.ts')
    resetGreetingSpeechGate()
    const played = await playGreetingSpeech("Hi, I'm Allay, your assistant. Shall I show you what I can do?")
    assert.equal(played, false)
    assert.equal(warnings.length > 0, true)
    resetGreetingSpeechGate()
  } finally {
    globalThis.fetch = originalFetch
    globalThis.Audio = originalAudio
    globalThis.AudioContext = originalAudioContext
    console.warn = originalWarn
    if (originalWindow === undefined) {
      // @ts-expect-error test cleanup
      delete globalThis.window
    }
  }
})

test('the greeting speech helper plays only once until the gate is reset', async () => {
  const originalFetch = globalThis.fetch
  const originalAudio = globalThis.Audio
  const originalAudioContext = globalThis.AudioContext
  const originalWindow = globalThis.window
  if (typeof globalThis.window === 'undefined') {
    Object.defineProperty(globalThis, 'window', { value: globalThis, configurable: true })
  }
  let ttsCalls = 0
  globalThis.fetch = (async (input: RequestInfo | URL) => {
    const url = String(input)
    if (url.includes('/api/health')) {
      return new Response(JSON.stringify({ openaiVoice: true, browserVoice: false }), { headers: { 'content-type': 'application/json' } })
    }
    ttsCalls += 1
    return new Response(new Uint8Array(32), { status: 200, headers: { 'content-type': 'audio/mpeg' } })
  }) as typeof fetch
  globalThis.AudioContext = class {
    state = 'running'
    resume() { return Promise.resolve() }
    close() { return Promise.resolve() }
  } as unknown as typeof AudioContext
  globalThis.Audio = class {
    preload = ''
    src = ''
    paused = true
    ended = false
    setAttribute() {}
    removeAttribute() {}
    addEventListener() {}
    removeEventListener() {}
    load() {}
    pause() { this.paused = true }
    play() { this.paused = false; return Promise.resolve() }
  } as unknown as typeof Audio
  try {
    const { playGreetingSpeech, resetGreetingSpeechGate } = await import('../lib/client/greetingSpeech.ts')
    resetGreetingSpeechGate()
    const line = "Hi, I'm Allay, your assistant. Shall I show you what I can do?"
    assert.equal(await playGreetingSpeech(line), true)
    assert.equal(await playGreetingSpeech(line), true)
    assert.equal(ttsCalls, 1)
    resetGreetingSpeechGate()
  } finally {
    globalThis.fetch = originalFetch
    globalThis.Audio = originalAudio
    globalThis.AudioContext = originalAudioContext
    if (originalWindow === undefined) {
      // @ts-expect-error test cleanup
      delete globalThis.window
    }
  }
})

test('microphone access waits for a live voice session', () => {
  const overlay = readFileSync(join(root, 'src/allay/AllayOverlay.tsx'), 'utf8')
  const greeting = readFileSync(join(root, 'components/AllayGreeting.tsx'), 'utf8')
  const boot = overlay.slice(overlay.indexOf('const stopWatch = watchAllayAudioVisibility();'), overlay.indexOf('}, []);'))
  assert.equal(boot.includes('microphonePermission'), false)
  assert.equal(boot.includes('ensureAllayMic'), false)
  assert.equal(boot.includes('startWake'), false)
  assert.equal(boot.includes('getUserMedia'), false)
  assert.match(overlay, /function startWake\(\) \{\s*if \(appStorePage \|\| !liveVoiceRef\.current/)
  assert.match(overlay, /async function startConversation[\s\S]*liveVoiceRef\.current = true/)
  assert.match(overlay, /async function enableListen[\s\S]*liveVoiceRef\.current = true/)
  assert.equal(greeting.includes('getUserMedia'), false)
  assert.equal(greeting.includes('ensureAllayMic'), false)
  assert.equal(greeting.includes('microphonePermission'), false)
})

test('greeting resume is capped and a dismiss cancels speech that is still loading', async () => {
  const speech = readFileSync(join(root, 'lib/client/greetingSpeech.ts'), 'utf8')
  const greeting = readFileSync(join(root, 'components/AllayGreeting.tsx'), 'utf8')
  const overlay = readFileSync(join(root, 'src/allay/AllayOverlay.tsx'), 'utf8')
  const voice = readFileSync(join(root, 'lib/client/voiceMode.ts'), 'utf8')
  const audio = readFileSync(join(root, 'src/allay/audioSession.ts'), 'utf8')
  assert.match(speech, /GREETING_RESUME_TIMEOUT_MS = 300/)
  assert.match(speech, /Load must not wait on AudioContext\.resume/)
  assert.match(greeting, /void unlockGreetingAudio\(\)/)
  assert.equal(greeting.includes('await unlockGreetingAudio()'), false)
  assert.match(greeting, /greetingAutoplaySucceeded\(\)/)
  assert.match(overlay, /cancelAllaySpeechRequests\(\)/)
  assert.match(overlay, /function endConversation\(\) \{[\s\S]*cancelAllaySpeechRequests\(\)/)
  assert.match(voice, /signal/)
  assert.match(voice, /AbortController/)
  assert.match(audio, /greetingSpeechIsPlaying\(\)/)
  assert.match(audio, /if \(speechIsPlaying\(\) \|\| greetingSpeechIsPlaying\(\)\)/)

  const originalFetch = globalThis.fetch
  const originalAudio = globalThis.Audio
  const originalAudioContext = globalThis.AudioContext
  const originalWindow = globalThis.window
  if (typeof globalThis.window === 'undefined') {
    Object.defineProperty(globalThis, 'window', { value: globalThis, configurable: true })
  }
  let playCalls = 0
  let releaseTts: (() => void) | null = null
  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input)
    if (init?.signal?.aborted) throw new DOMException('aborted', 'AbortError')
    if (url.includes('/api/health')) {
      return new Response(JSON.stringify({ openaiVoice: true, browserVoice: false }), { headers: { 'content-type': 'application/json' } })
    }
    await new Promise<void>((resolve, reject) => {
      releaseTts = resolve
      init?.signal?.addEventListener('abort', () => reject(new DOMException('aborted', 'AbortError')))
    })
    return new Response(new Uint8Array(32), { status: 200, headers: { 'content-type': 'audio/mpeg' } })
  }) as typeof fetch
  globalThis.AudioContext = class {
    state = 'suspended'
    resume() { return new Promise(() => undefined) }
    close() { return Promise.resolve() }
  } as unknown as typeof AudioContext
  globalThis.Audio = class {
    preload = ''
    src = ''
    paused = true
    ended = false
    setAttribute() {}
    removeAttribute() { this.src = '' }
    addEventListener() {}
    removeEventListener() {}
    load() {}
    pause() { this.paused = true }
    play() { playCalls += 1; this.paused = false; return Promise.resolve() }
  } as unknown as typeof Audio
  try {
    const speechModule = await import('../lib/client/greetingSpeech.ts')
    speechModule.resetGreetingSpeechGate()
    const pending = speechModule.playGreetingSpeech("Hi, I'm Allay, your assistant. Shall I show you what I can do?")
    await new Promise((resolve) => setTimeout(resolve, 30))
    const unlockStarted = Date.now()
    await speechModule.unlockGreetingAudio()
    assert.equal(Date.now() - unlockStarted < 800, true)
    speechModule.cancelGreetingSpeech()
    releaseTts?.()
    assert.equal(await pending, false)
    await new Promise((resolve) => setTimeout(resolve, 30))
    assert.equal(playCalls, 0)
    speechModule.resetGreetingSpeechGate()
  } finally {
    globalThis.fetch = originalFetch
    globalThis.Audio = originalAudio
    globalThis.AudioContext = originalAudioContext
    if (originalWindow === undefined) {
      // @ts-expect-error test cleanup
      delete globalThis.window
    }
  }
})

test('a cancelled live speech request does not return audio', async () => {
  const originalFetch = globalThis.fetch
  const originalWindow = globalThis.window
  if (typeof globalThis.window === 'undefined') {
    Object.defineProperty(globalThis, 'window', { value: globalThis, configurable: true })
  }
  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input)
    if (url.includes('/api/health')) {
      return new Response(JSON.stringify({ openaiVoice: true, browserVoice: false }), { headers: { 'content-type': 'application/json' } })
    }
    await new Promise<void>((resolve, reject) => {
      const timer = setTimeout(resolve, 1500)
      init?.signal?.addEventListener('abort', () => {
        clearTimeout(timer)
        reject(new DOMException('aborted', 'AbortError'))
      })
    })
    if (init?.signal?.aborted) throw new DOMException('aborted', 'AbortError')
    return new Response(new Uint8Array(32), { status: 200, headers: { 'content-type': 'audio/mpeg' } })
  }) as typeof fetch
  try {
    const voice = await import('../lib/client/voiceMode.ts')
    voice.beginAllaySpeechRequest()
    const pending = voice.fetchAllaySpeech('Hello there', 'English', 3)
    await new Promise((resolve) => setTimeout(resolve, 20))
    voice.cancelAllaySpeechRequests()
    assert.equal(await pending, null)
  } finally {
    globalThis.fetch = originalFetch
    if (originalWindow === undefined) {
      // @ts-expect-error test cleanup
      delete globalThis.window
    }
  }
})

test('public pages stay free of the signed-in greeting overlay', () => {
  for (const file of ['components/PublicHome.tsx', 'components/LegalPage.tsx', 'app/login/page.tsx', 'app/privacy/page.tsx', 'app/terms/page.tsx', 'app/sms-consent/page.tsx', 'app/apps/page.tsx', 'app/apps/study/page.tsx', 'components/StudyPage.tsx']) {
    const source = readFileSync(join(root, file), 'utf8')
    assert.equal(source.includes('AllayGreeting'), false, file)
    assert.equal(source.includes('allay-greeting'), false, file)
  }
})
