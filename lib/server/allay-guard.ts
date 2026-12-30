const buckets = new Map<string, { count: number; reset: number }>()
const WINDOW_MS = 60 * 60 * 1000

export type AllayPaidKind = 'tts' | 'realtime' | 'allay'

const PAID_LIMITS: Record<AllayPaidKind, number> = {
  tts: 36,
  realtime: 16,
  allay: 36,
}

export const ALLAY_TTS_MAX_CHARS = 1400
export const ALLAY_TTS_MAX_BODY = 8_000

export function isCrossSite(request: Request): boolean {
  const site = request.headers.get('sec-fetch-site')
  if (site) return site !== 'same-origin' && site !== 'none'
  const origin = request.headers.get('origin')
  if (!origin || origin === 'null') return request.method !== 'GET'
  try {
    return new URL(origin).origin !== new URL(request.url).origin
  } catch {
    return true
  }
}

export function clientKey(request: Request): string {
  const forwarded = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim()
  return forwarded || request.headers.get('x-real-ip')?.trim() || 'local'
}

export function allow(key: string, limit = 40): boolean {
  const now = Date.now()
  if (buckets.size > 4000) {
    for (const [entry, bucket] of buckets) {
      if (bucket.reset < now) buckets.delete(entry)
    }
  }
  const bucket = buckets.get(key)
  if (!bucket || bucket.reset < now) {
    buckets.set(key, { count: 1, reset: now + WINDOW_MS })
    return true
  }
  if (bucket.count >= limit) return false
  bucket.count += 1
  return true
}

export function allowPaid(request: Request, kind: AllayPaidKind): boolean {
  return allow(`ip:${clientKey(request)}:${kind}`, PAID_LIMITS[kind])
}

export function rejectCrossSite(request: Request): Response | null {
  if (request.method !== 'GET' && isCrossSite(request)) {
    return Response.json({ error: 'cross_site' }, { status: 403 })
  }
  return null
}

export function resetAllayRateLimitForTests() {
  buckets.clear()
}
