export const STUDY_TOPIC_MAX = 300
export const STUDY_PLAN_MAX_TOKENS = 1200
export const STUDY_NARRATION_MAX_CHARS = 700
export const STUDY_PLAN_MIN_LESSONS = 3
export const STUDY_PLAN_MAX_LESSONS = 5

export const STUDY_VISITOR_PLAN_LIMIT = 2
export const STUDY_VISITOR_NARRATION_LIMIT = 6
export const STUDY_SITE_PLAN_LIMIT = 40
export const STUDY_SITE_NARRATION_LIMIT = 150
export const DEMO_VISITOR_CHAT_LIMIT = 3
export const DEMO_VISITOR_TTS_LIMIT = 6
export const DEMO_VISITOR_REALTIME_LIMIT = 1
export const DEMO_SITE_CHAT_LIMIT = 60
export const DEMO_SITE_TTS_LIMIT = 150
export const DEMO_SITE_REALTIME_LIMIT = 10
export const DEMO_REALTIME_MAX_SECONDS = 120
export const STUDY_BURST_SECONDS = 5
export const STUDY_DAY_TIMEZONE = 'America/Chicago'

export const STUDY_LIMIT_MESSAGE = "Allay has reached today's free study limit. Please try again tomorrow."
export const STUDY_BREAK_MESSAGE = 'Study lessons are taking a short break. Please try again soon.'
export const STUDY_WAIT_MESSAGE = 'Please wait a few seconds and try again.'
export const DEMO_LIMIT_MESSAGE = "Allay has reached today's free demo limit. Please try again tomorrow."
export const DEMO_BREAK_MESSAGE = 'Allay is taking a short break. Please try again soon.'

export const STUDY_COOKIE_NAME = 'allay_study_vid'

export type StudyLesson = {
  title: string
  summary: string
  narration: string
}

export type StudyPlan = {
  topic: string
  lessons: StudyLesson[]
}

export function chicagoDay(now = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: STUDY_DAY_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now)
}

export function cleanStudyTopic(value: unknown): string {
  return String(value ?? '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, STUDY_TOPIC_MAX)
}

export function cleanNarrationText(value: unknown): string {
  return String(value ?? '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, STUDY_NARRATION_MAX_CHARS)
}

export function parseStudyPlan(raw: string, topic: string): StudyPlan | null {
  const trimmed = raw.trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '')
  let parsed: unknown
  try {
    parsed = JSON.parse(trimmed)
  } catch {
    return null
  }
  if (!parsed || typeof parsed !== 'object') return null
  const lessonsRaw = (parsed as { lessons?: unknown }).lessons
  if (!Array.isArray(lessonsRaw)) return null
  const lessons: StudyLesson[] = []
  for (const item of lessonsRaw.slice(0, STUDY_PLAN_MAX_LESSONS)) {
    if (!item || typeof item !== 'object') continue
    const row = item as Record<string, unknown>
    const title = String(row.title ?? '').replace(/\s+/g, ' ').trim().slice(0, 80)
    const summary = String(row.summary ?? '').replace(/\s+/g, ' ').trim().slice(0, 220)
    const narration = cleanNarrationText(row.narration)
    if (title.length < 2 || narration.length < 2) continue
    lessons.push({ title, summary, narration })
  }
  if (lessons.length < STUDY_PLAN_MIN_LESSONS) return null
  return { topic, lessons }
}

export function isNoCreditError(error: unknown): boolean {
  const record = error && typeof error === 'object' ? error as { status?: unknown; code?: unknown; message?: unknown } : {}
  const status = typeof record.status === 'number' ? record.status : 0
  const code = typeof record.code === 'string' ? record.code.toLowerCase() : ''
  const message = typeof record.message === 'string' ? record.message.toLowerCase() : String(error ?? '').toLowerCase()
  if (code.includes('insufficient_quota') || code.includes('billing')) return true
  if (message.includes('insufficient_quota') || message.includes('exceeded your current quota') || message.includes('no credits') || message.includes('billing')) return true
  if (status === 402) return true
  return false
}
