import {
  DEMO_SITE_CHAT_LIMIT,
  DEMO_SITE_REALTIME_LIMIT,
  DEMO_SITE_TTS_LIMIT,
  DEMO_VISITOR_CHAT_LIMIT,
  DEMO_VISITOR_REALTIME_LIMIT,
  DEMO_VISITOR_TTS_LIMIT,
  STUDY_BURST_SECONDS,
  STUDY_SITE_NARRATION_LIMIT,
  STUDY_SITE_PLAN_LIMIT,
  STUDY_VISITOR_NARRATION_LIMIT,
  STUDY_VISITOR_PLAN_LIMIT,
} from '../study.ts'

export type StudyUsageKind = 'plan' | 'narration' | 'chat' | 'tts' | 'realtime'

export type StudyConsumeInput = {
  day: string
  cookieId: string
  ipHash: string
  kind: StudyUsageKind
  nowMs: number
}

export type StudyConsumeResult =
  | { ok: true }
  | { ok: false; reason: 'limit' | 'burst' | 'unavailable' }

export type StudyCounterStore = {
  consume(input: StudyConsumeInput): Promise<StudyConsumeResult>
  realtimeStartedAt?(cookieId: string, ipHash: string, day: string): Promise<number | null>
}

type Bucket = {
  counts: Record<StudyUsageKind, number>
  lastRequestAt: number
  realtimeStartedAt: number
}

function emptyBucket(): Bucket {
  return {
    counts: { plan: 0, narration: 0, chat: 0, tts: 0, realtime: 0 },
    lastRequestAt: 0,
    realtimeStartedAt: 0,
  }
}

export function visitorLimitFor(kind: StudyUsageKind) {
  if (kind === 'plan') return STUDY_VISITOR_PLAN_LIMIT
  if (kind === 'narration') return STUDY_VISITOR_NARRATION_LIMIT
  if (kind === 'chat') return DEMO_VISITOR_CHAT_LIMIT
  if (kind === 'tts') return DEMO_VISITOR_TTS_LIMIT
  return DEMO_VISITOR_REALTIME_LIMIT
}

export function siteLimitFor(kind: StudyUsageKind) {
  if (kind === 'plan') return STUDY_SITE_PLAN_LIMIT
  if (kind === 'narration') return STUDY_SITE_NARRATION_LIMIT
  if (kind === 'chat') return DEMO_SITE_CHAT_LIMIT
  if (kind === 'tts') return DEMO_SITE_TTS_LIMIT
  return DEMO_SITE_REALTIME_LIMIT
}

export function createMemoryStudyStore(seed: Record<string, Bucket> = {}): StudyCounterStore & { buckets: Map<string, Bucket> } {
  const buckets = new Map<string, Bucket>(Object.entries(seed))
  return {
    buckets,
    async consume(input) {
      const keys = [
        `site:${input.day}`,
        `cookie:${input.day}:${input.cookieId}`,
        `ip:${input.day}:${input.ipHash}`,
      ]
      const rows = keys.map((key) => buckets.get(key) ?? emptyBucket())
      const burstMs = STUDY_BURST_SECONDS * 1000
      if (rows[1].lastRequestAt && input.nowMs - rows[1].lastRequestAt < burstMs) return { ok: false, reason: 'burst' }
      if (rows[2].lastRequestAt && input.nowMs - rows[2].lastRequestAt < burstMs) return { ok: false, reason: 'burst' }
      if (rows[0].counts[input.kind] >= siteLimitFor(input.kind)) return { ok: false, reason: 'limit' }
      if (rows[1].counts[input.kind] >= visitorLimitFor(input.kind)) return { ok: false, reason: 'limit' }
      if (rows[2].counts[input.kind] >= visitorLimitFor(input.kind)) return { ok: false, reason: 'limit' }
      for (let i = 0; i < keys.length; i += 1) {
        const next = {
          counts: { ...rows[i].counts, [input.kind]: rows[i].counts[input.kind] + 1 },
          lastRequestAt: input.nowMs,
          realtimeStartedAt: input.kind === 'realtime' ? input.nowMs : rows[i].realtimeStartedAt,
        }
        buckets.set(keys[i], next)
      }
      return { ok: true }
    },
    async realtimeStartedAt(cookieId, ipHash, day) {
      const cookie = buckets.get(`cookie:${day}:${cookieId}`)
      const ip = buckets.get(`ip:${day}:${ipHash}`)
      const started = Math.max(cookie?.realtimeStartedAt ?? 0, ip?.realtimeStartedAt ?? 0)
      return started || null
    },
  }
}

export function createUnavailableStudyStore(): StudyCounterStore {
  return {
    async consume() {
      return { ok: false, reason: 'unavailable' }
    },
    async realtimeStartedAt() {
      return null
    },
  }
}

export function createSupabaseStudyStore(): StudyCounterStore {
  return {
    async consume(input) {
      const { createAdminSupabase } = await import('../supabase-server')
      const admin = createAdminSupabase()
      if (!admin) return { ok: false, reason: 'unavailable' }
      try {
        const { data, error } = await admin.rpc('study_usage_consume', {
          p_day: input.day,
          p_cookie: input.cookieId,
          p_ip: input.ipHash,
          p_kind: input.kind,
          p_now: new Date(input.nowMs).toISOString(),
          p_burst_seconds: STUDY_BURST_SECONDS,
          p_visitor_plan_limit: STUDY_VISITOR_PLAN_LIMIT,
          p_visitor_narration_limit: STUDY_VISITOR_NARRATION_LIMIT,
          p_site_plan_limit: STUDY_SITE_PLAN_LIMIT,
          p_site_narration_limit: STUDY_SITE_NARRATION_LIMIT,
          p_visitor_chat_limit: DEMO_VISITOR_CHAT_LIMIT,
          p_visitor_tts_limit: DEMO_VISITOR_TTS_LIMIT,
          p_visitor_realtime_limit: DEMO_VISITOR_REALTIME_LIMIT,
          p_site_chat_limit: DEMO_SITE_CHAT_LIMIT,
          p_site_tts_limit: DEMO_SITE_TTS_LIMIT,
          p_site_realtime_limit: DEMO_SITE_REALTIME_LIMIT,
        })
        if (error || !data || typeof data !== 'object') return { ok: false, reason: 'unavailable' }
        const result = data as { ok?: unknown; reason?: unknown }
        if (result.ok === true) return { ok: true }
        if (result.reason === 'burst') return { ok: false, reason: 'burst' }
        if (result.reason === 'limit') return { ok: false, reason: 'limit' }
        return { ok: false, reason: 'unavailable' }
      } catch {
        return { ok: false, reason: 'unavailable' }
      }
    },
    async realtimeStartedAt(cookieId, _ipHash, day) {
      const { createAdminSupabase } = await import('../supabase-server')
      const admin = createAdminSupabase()
      if (!admin) return null
      const { data, error } = await admin
        .from('study_usage')
        .select('realtime_started_at')
        .eq('day', day)
        .eq('scope', 'cookie')
        .eq('subject', cookieId)
        .maybeSingle()
      if (error || !data?.realtime_started_at) return null
      return Date.parse(String(data.realtime_started_at))
    },
  }
}

let testStore: StudyCounterStore | null = null

export function setStudyStoreForTests(store: StudyCounterStore | null) {
  testStore = store
}

export function getStudyStore(): StudyCounterStore {
  return testStore ?? createSupabaseStudyStore()
}
