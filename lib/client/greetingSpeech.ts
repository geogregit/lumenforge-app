let greetingPlay: 'idle' | 'active' | 'played' = 'idle'
let greetingInflight: Promise<boolean> | null = null

export function resetGreetingSpeechGate() {
  greetingPlay = 'idle'
  greetingInflight = null
}

/** Play the dashboard greeting through /api/tts. Failures stay silent. */
export async function playGreetingSpeech(text: string): Promise<boolean> {
  if (greetingPlay === 'played') return true
  if (greetingInflight) {
    const played = await greetingInflight
    if (played) return true
  }
  greetingInflight = playGreetingSpeechOnce(text)
  try {
    return await greetingInflight
  } finally {
    greetingInflight = null
  }
}

async function playGreetingSpeechOnce(text: string): Promise<boolean> {
  if (greetingPlay === 'played') return true
  const clean = text.replace(/\s+/g, ' ').trim().slice(0, 1400)
  if (clean.length < 2) return false
  greetingPlay = 'active'

  let objectUrl = ''
  try {
    const health = await fetch('/api/health', { cache: 'no-store' })
    const mode = (await health.json()) as { openaiVoice?: unknown }
    if (mode.openaiVoice !== true) {
      greetingPlay = 'idle'
      return false
    }

    const response = await fetch('/api/tts', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ text: clean, voice: 'coral', language: 'English' }),
    })
    const type = response.headers.get('content-type') ?? ''
    if (!response.ok || !type.includes('audio')) {
      greetingPlay = 'idle'
      return false
    }
    const blob = await response.blob()
    if (blob.size <= 16) {
      greetingPlay = 'idle'
      return false
    }
    objectUrl = URL.createObjectURL(blob)
  } catch (error) {
    greetingPlay = 'idle'
    console.warn('[Allay speech] greeting speech request failed', error)
    return false
  }

  try {
    if (typeof window === 'undefined' || typeof Audio === 'undefined') {
      greetingPlay = 'idle'
      return false
    }
    if (!(await greetingAudioDeviceReady())) {
      greetingPlay = 'idle'
      return false
    }
    const audio = new Audio()
    audio.preload = 'auto'
    audio.setAttribute('playsinline', 'true')
    audio.setAttribute('webkit-playsinline', 'true')
    audio.src = objectUrl
    await audio.play()
    greetingPlay = 'played'
    return true
  } catch (error) {
    greetingPlay = 'idle'
    console.warn('[Allay speech] greeting playback failed', error)
    return false
  }
}

async function greetingAudioDeviceReady(): Promise<boolean> {
  try {
    const Ctor = window.AudioContext || (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!Ctor) return true
    const context = new Ctor()
    try {
      if (context.state === 'suspended') {
        await Promise.race([
          context.resume(),
          new Promise((_, reject) => {
            window.setTimeout(() => reject(new Error('audio_resume_timeout')), 1200)
          }),
        ])
      }
      return context.state === 'running'
    } catch (error) {
      console.warn('[Allay speech] greeting AudioContext failed', error)
      return false
    } finally {
      try {
        void context.close().catch((error) => {
          console.warn('[Allay speech] greeting AudioContext close failed', error)
        })
      } catch (error) {
        console.warn('[Allay speech] greeting AudioContext close failed', error)
      }
    }
  } catch (error) {
    console.warn('[Allay speech] greeting AudioContext failed', error)
    return false
  }
}
