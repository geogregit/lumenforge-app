export const GREETING_RESUME_TIMEOUT_MS = 300

type GreetingOutcome = 'idle' | 'loading' | 'playing' | 'ended' | 'blocked' | 'failed'
type GreetingSource = 'autoplay' | 'gesture' | null

let greetingGeneration = 0
let greetingAbort: AbortController | null = null
let greetingOutcome: GreetingOutcome = 'idle'
let greetingSource: GreetingSource = null
let greetingAudio: HTMLAudioElement | null = null
let greetingObjectUrl = ''
let greetingInflight: Promise<boolean> | null = null
let greetingEndWait: Promise<void> | null = null
let finishGreetingEnd: (() => void) | null = null

export function resetGreetingSpeechGate() {
  cancelGreetingSpeech()
  greetingOutcome = 'idle'
  greetingSource = null
}

export function cancelGreetingSpeech() {
  greetingGeneration += 1
  greetingAbort?.abort()
  greetingAbort = null
  greetingInflight = null
  greetingEndWait = null
  finishGreetingEnd?.()
  finishGreetingEnd = null
  stopGreetingElement()
  greetingOutcome = 'idle'
  greetingSource = null
}

export function greetingSpeechIsPlaying() {
  return Boolean(greetingAudio && !greetingAudio.paused && !greetingAudio.ended && greetingOutcome === 'playing')
}

export function greetingAutoplaySucceeded() {
  return greetingSource === 'autoplay' && (greetingOutcome === 'playing' || greetingOutcome === 'ended')
}

export function waitForGreetingSpeechEnd() {
  return waitForGreetingEnd()
}

export function greetingSpeechSnapshot() {
  return {
    outcome: greetingOutcome,
    playing: greetingSpeechIsPlaying(),
    currentTime: greetingAudio?.currentTime ?? 0,
    duration: greetingAudio?.duration ?? 0,
    generation: greetingGeneration,
  }
}

/** Resume audio from a tap. Never pauses or replaces a greeting that is already playing. */
export async function unlockGreetingAudio() {
  if (typeof window === 'undefined') return false
  try {
    const Ctor = window.AudioContext || (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!Ctor) return true
    const context = new Ctor()
    try {
      if (context.state === 'suspended') {
        await Promise.race([
          context.resume().catch((error) => {
            console.warn('[Allay speech] greeting AudioContext resume failed', error)
          }),
          new Promise<void>((resolve) => {
            window.setTimeout(resolve, GREETING_RESUME_TIMEOUT_MS)
          }),
        ])
      }
      return context.state === 'running' || greetingSpeechIsPlaying()
    } finally {
      void context.close().catch((error) => {
        console.warn('[Allay speech] greeting AudioContext close failed', error)
      })
    }
  } catch (error) {
    console.warn('[Allay speech] greeting AudioContext failed', error)
    return greetingSpeechIsPlaying()
  }
}

/** Play the dashboard greeting through /api/tts. Failures stay silent. */
export async function playGreetingSpeech(text: string, options: { waitForEnd?: boolean; fromGesture?: boolean } = {}): Promise<boolean> {
  if (greetingOutcome === 'ended' || greetingOutcome === 'playing') {
    if (options.waitForEnd && greetingSource === 'gesture') await waitForGreetingEnd()
    return true
  }
  if (greetingInflight) {
    const generation = greetingGeneration
    const started = await greetingInflight
    if (generation !== greetingGeneration) return false
    if (started) {
      if (options.waitForEnd && greetingSource === 'gesture') await waitForGreetingEnd()
      return true
    }
    if (!options.fromGesture) return false
  }
  const generation = greetingGeneration
  const task = playGreetingSpeechOnce(text, generation, Boolean(options.fromGesture))
  greetingInflight = task
  try {
    const started = await task
    if (options.waitForEnd && started && generation === greetingGeneration) await waitForGreetingEnd()
    return started && generation === greetingGeneration
  } finally {
    if (greetingInflight === task) greetingInflight = null
  }
}

async function playGreetingSpeechOnce(text: string, generation: number, fromGesture: boolean): Promise<boolean> {
  const clean = text.replace(/\s+/g, ' ').trim().slice(0, 1400)
  if (clean.length < 2) return false
  greetingOutcome = 'loading'
  greetingAbort?.abort()
  const abort = new AbortController()
  greetingAbort = abort

  // Load must not wait on AudioContext.resume(). A tap may resume, capped at 300ms.
  if (fromGesture) void unlockGreetingAudio()

  if (fromGesture && greetingAudio?.src && greetingObjectUrl) {
    return startGreetingElement(greetingAudio, greetingObjectUrl, generation, fromGesture)
  }

  let objectUrl = ''
  try {
    const health = await fetch('/api/health', { cache: 'no-store', signal: abort.signal })
    if (generation !== greetingGeneration) return false
    const mode = (await health.json()) as { openaiVoice?: unknown }
    if (mode.openaiVoice !== true) {
      greetingOutcome = 'failed'
      return false
    }

    const response = await fetch('/api/tts', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ text: clean, voice: 'coral', language: 'English' }),
      signal: abort.signal,
    })
    if (generation !== greetingGeneration) return false
    const type = response.headers.get('content-type') ?? ''
    if (!response.ok || !type.includes('audio')) {
      greetingOutcome = 'failed'
      return false
    }
    const blob = await response.blob()
    if (generation !== greetingGeneration) return false
    if (blob.size <= 16) {
      greetingOutcome = 'failed'
      return false
    }
    objectUrl = URL.createObjectURL(blob)
  } catch (error) {
    if (generation !== greetingGeneration || abort.signal.aborted) return false
    greetingOutcome = 'failed'
    console.warn('[Allay speech] greeting speech request failed', error)
    return false
  }

  if (generation !== greetingGeneration) {
    URL.revokeObjectURL(objectUrl)
    return false
  }

  try {
    if (typeof window === 'undefined' || typeof Audio === 'undefined') {
      greetingOutcome = 'failed'
      URL.revokeObjectURL(objectUrl)
      return false
    }
    const audio = greetingAudio ?? new Audio()
    greetingAudio = audio
    audio.preload = 'auto'
    audio.setAttribute('playsinline', 'true')
    audio.setAttribute('webkit-playsinline', 'true')
    if (greetingObjectUrl && greetingObjectUrl !== objectUrl) URL.revokeObjectURL(greetingObjectUrl)
    greetingObjectUrl = objectUrl
    audio.src = objectUrl
    return await startGreetingElement(audio, objectUrl, generation, fromGesture)
  } catch (error) {
    if (generation !== greetingGeneration) return false
    greetingOutcome = 'failed'
    console.warn('[Allay speech] greeting playback failed', error)
    return false
  }
}

async function startGreetingElement(audio: HTMLAudioElement, objectUrl: string, generation: number, fromGesture: boolean): Promise<boolean> {
  try {
    if (generation !== greetingGeneration) {
      URL.revokeObjectURL(objectUrl)
      return false
    }
    const ended = new Promise<void>((resolve) => {
      const finish = () => {
        audio.removeEventListener('ended', finish)
        if (finishGreetingEnd === finish) finishGreetingEnd = null
        if (generation === greetingGeneration && greetingOutcome === 'playing') greetingOutcome = 'ended'
        resolve()
      }
      finishGreetingEnd = finish
      audio.addEventListener('ended', finish)
    })
    greetingEndWait = ended
    const playAttempt = audio.play()
    await playAttempt
    if (generation !== greetingGeneration) {
      audio.pause()
      return false
    }
    greetingSource = fromGesture ? 'gesture' : 'autoplay'
    greetingOutcome = audio.ended ? 'ended' : 'playing'
    return true
  } catch (error) {
    if (generation !== greetingGeneration) return false
    const name = error instanceof DOMException ? error.name : ''
    greetingOutcome = name === 'NotAllowedError' ? 'blocked' : 'failed'
    console.warn('[Allay speech] greeting playback failed', error)
    return false
  }
}

function waitForGreetingEnd() {
  if (greetingOutcome === 'ended' || !greetingAudio || greetingAudio.ended) return Promise.resolve()
  return greetingEndWait ?? Promise.resolve()
}

function stopGreetingElement() {
  if (greetingAudio) {
    try {
      greetingAudio.pause()
      greetingAudio.removeAttribute('src')
      greetingAudio.load()
    } catch (error) {
      console.warn('[Allay speech] greeting stop failed', error)
    }
    greetingAudio = null
  }
  if (greetingObjectUrl) {
    URL.revokeObjectURL(greetingObjectUrl)
    greetingObjectUrl = ''
  }
}
