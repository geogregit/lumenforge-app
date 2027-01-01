import {
  STUDY_BURST_SECONDS,
  STUDY_SITE_NARRATION_LIMIT,
  STUDY_SITE_PLAN_LIMIT,
  STUDY_VISITOR_NARRATION_LIMIT,
  STUDY_VISITOR_PLAN_LIMIT,
} from '../study.ts'

export type StudyUsageKind = 'plan' | 'narration'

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
}

type Bucket = {
  plans: number
  narrations: number
  lastRequestAt: number
}

function emptyBucket(): Bucket {
  return { plans: 0, narrations: 0, lastRequestAt: 0 }
}

function visitorLimit(kind: StudyUsageKind) {
  return kind === 'plan' ? STUDY_VISITOR_PLAN_LIMIT : STUDY_VISITOR_NARRATION_LIMIT
}

function siteLimit(kind: StudyUsageKind) {
  return kind === 'plan' ? STUDY_SITE_PLAN_LIMIT : STUDY_SITE_NARRATION_LIMIT
}

function countOf(bucket: Bucket, kind: StudyUsageKind) {
  return kind === 'plan' ? bucket.plans : bucket.narrations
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
      if (countOf(rows[0], input.kind) >= siteLimit(input.kind)) return { ok: false, reason: 'limit' }
      if (countOf(rows[1], input.kind) >= visitorLimit(input.kind)) return { ok: false, reason: 'limit' }
      if (countOf(rows[2], input.kind) >= visitorLimit(input.kind)) return { ok: false, reason: 'limit' }
      for (let i = 0; i < keys.length; i += 1) {
        const next = { ...rows[i], lastRequestAt: input.nowMs }
        if (input.kind === 'plan') next.plans += 1
        else next.narrations += 1
        buckets.set(keys[i], next)
      }
      return { ok: true }
    },
  }
}

export function createUnavailableStudyStore(): StudyCounterStore {
  return {
    async consume() {
      return { ok: false, reason: 'unavailable' }
    },
  }
}

export function createSupabaseStudyStore(): StudyCounterStore {
  return {
    async consume(input) {
      const { createAdminSupabase } = await import('../supabase-server.ts')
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
  }
}

let testStore: StudyCounterStore | null = null

export function setStudyStoreForTests(store: StudyCounterStore | null) {
  testStore = store
}

export function getStudyStore(): StudyCounterStore {
  return testStore ?? createSupabaseStudyStore()
}
