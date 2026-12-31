type VoiceMode = {
  openaiVoice: boolean
  browserVoice: boolean
}

let mode: VoiceMode = {
  openaiVoice: false,
  browserVoice: false,
}

let pending: Promise<VoiceMode> | null = null
let speechGeneration = 0
let speechAbort: AbortController | null = null

export function beginAllaySpeechRequest() {
  if (speechAbort && !speechAbort.signal.aborted) return speechAbort.signal
  speechAbort = new AbortController()
  speechGeneration += 1
  return speechAbort.signal
}

export function cancelAllaySpeechRequests() {
  speechGeneration += 1
  speechAbort?.abort()
  speechAbort = null
}

export function allaySpeechGeneration() {
  return speechGeneration
}

export function voiceMode(): VoiceMode {
  return mode
}

export function loadVoiceMode(): Promise<VoiceMode> {
  if (pending) return pending
  pending = fetch('/api/health', { cache: 'no-store' })
    .then(async (response) => {
      const body = (await response.json()) as { openaiVoice?: unknown; browserVoice?: unknown }
      mode = {
        openaiVoice: body.openaiVoice === true,
        browserVoice: false,
      }
      return mode
    })
    .catch(() => mode)
  return pending
}

export async function fetchAllaySpeech(text: string, language: string, attempts = 3): Promise<string | null> {
  const clean = text.replace(/\s+/g, ' ').trim().slice(0, 1400)
  if (clean.length < 2) return null
  const generation = speechGeneration
  const signal = speechAbort?.signal
  const current = await loadVoiceMode()
  if (generation !== speechGeneration || signal?.aborted) return null
  if (!current.openaiVoice) return null
  const tries = Math.max(1, Math.min(3, attempts))
  for (let attempt = 0; attempt < tries; attempt += 1) {
    if (generation !== speechGeneration || signal?.aborted) return null
    try {
      const response = await fetch('/api/tts', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ text: clean, voice: 'coral', language }),
        signal,
      })
      if (generation !== speechGeneration || signal?.aborted) return null
      const type = response.headers.get('content-type') ?? ''
      if (response.ok && type.includes('audio')) {
        const blob = await response.blob()
        if (generation !== speechGeneration || signal?.aborted) return null
        if (blob.size > 16) return URL.createObjectURL(blob)
      }
    } catch (error) {
      if (generation !== speechGeneration || signal?.aborted) return null
      if (error instanceof DOMException && error.name === 'AbortError') return null
      /* retry OpenAI speech only */
    }
    if (attempt < tries - 1) await new Promise((resolve) => window.setTimeout(resolve, 280 * (attempt + 1)))
  }
  return null
}
