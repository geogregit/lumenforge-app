import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto'
import { STUDY_COOKIE_NAME, chicagoDay } from '../study.ts'
import { clientKey, rejectCrossSite } from './allay-guard.ts'
import { getStudyStore, type StudyConsumeResult, type StudyUsageKind } from './study-store.ts'

function cookieSecret(): string {
  return process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() || process.env.OPENAI_API_KEY?.trim() || ''
}

function sign(value: string, secret: string) {
  return createHmac('sha256', secret).update(value).digest('hex')
}

function safeEqual(left: string, right: string) {
  const a = Buffer.from(left)
  const b = Buffer.from(right)
  return a.length === b.length && timingSafeEqual(a, b)
}

export function hashStudyValue(value: string, secret = cookieSecret()): string {
  if (!secret) return ''
  return createHmac('sha256', secret).update(value).digest('hex')
}

export function readStudyCookie(header: string | null, secret = cookieSecret()): string | null {
  if (!secret || !header) return null
  const parts = header.split(';')
  for (const part of parts) {
    const [name, ...rest] = part.trim().split('=')
    if (name !== STUDY_COOKIE_NAME) continue
    const raw = decodeURIComponent(rest.join('='))
    const split = raw.lastIndexOf('.')
    if (split < 8) return null
    const id = raw.slice(0, split)
    const mac = raw.slice(split + 1)
    if (!/^[a-f0-9]{32}$/.test(id) || !safeEqual(mac, sign(id, secret))) return null
    return id
  }
  return null
}

export function mintStudyCookie(secret = cookieSecret()): { id: string; value: string } | null {
  if (!secret) return null
  const id = randomBytes(16).toString('hex')
  return { id, value: `${id}.${sign(id, secret)}` }
}

export function studyCookieHeader(value: string) {
  const secure = process.env.NODE_ENV === 'production' ? '; Secure' : ''
  return `${STUDY_COOKIE_NAME}=${encodeURIComponent(value)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=31536000${secure}`
}

export function rejectStudyRequest(request: Request): Response | null {
  if (request.method !== 'POST') {
    return Response.json({ error: 'method' }, { status: 405 })
  }
  return rejectCrossSite(request)
}

export async function consumeStudyQuota(request: Request, kind: StudyUsageKind): Promise<{
  result: StudyConsumeResult
  cookieValue: string | null
}> {
  const secret = cookieSecret()
  if (!secret) return { result: { ok: false, reason: 'unavailable' }, cookieValue: null }
  const existing = readStudyCookie(request.headers.get('cookie'), secret)
  const minted = existing ? null : mintStudyCookie(secret)
  const cookieId = existing ?? minted?.id ?? ''
  if (!cookieId) return { result: { ok: false, reason: 'unavailable' }, cookieValue: null }
  const ipHash = hashStudyValue(clientKey(request), secret)
  if (!ipHash) return { result: { ok: false, reason: 'unavailable' }, cookieValue: minted?.value ?? null }
  const result = await getStudyStore().consume({
    day: chicagoDay(),
    cookieId,
    ipHash,
    kind,
    nowMs: Date.now(),
  })
  return { result, cookieValue: minted?.value ?? null }
}

export function withStudyCookie(response: Response, cookieValue: string | null) {
  if (!cookieValue) return response
  const headers = new Headers(response.headers)
  headers.append('set-cookie', studyCookieHeader(cookieValue))
  return new Response(response.body, { status: response.status, headers })
}
