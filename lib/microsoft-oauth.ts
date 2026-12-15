import { randomBytes, timingSafeEqual } from 'node:crypto'

export const OAUTH_COOKIE = 'aa_ms_oauth'
export const OAUTH_MAX_AGE_SECONDS = 10 * 60
export const OAUTH_SCOPES = 'offline_access User.Read Mail.Send'

export type OAuthNext = '/settings' | '/help'

export type OAuthBundle = {
  state: string
  userId: string
  nextPath: OAuthNext
}

export type FetchLike = (url: string, init?: RequestInit) => Promise<Response>

export function createOAuthState() {
  return randomBytes(32).toString('hex')
}

export function packOAuthCookie(bundle: OAuthBundle) {
  return Buffer.from(JSON.stringify({
    state: bundle.state,
    userId: bundle.userId,
    nextPath: bundle.nextPath,
  })).toString('base64url')
}

export function unpackOAuthCookie(value: string | null | undefined): OAuthBundle | null {
  if (!value) return null
  try {
    const parsed = JSON.parse(Buffer.from(value, 'base64url').toString('utf8')) as Partial<OAuthBundle>
    if (typeof parsed.state !== 'string' || typeof parsed.userId !== 'string' || !parsed.state || !parsed.userId) return null
    return {
      state: parsed.state,
      userId: parsed.userId,
      nextPath: parsed.nextPath === '/help' ? '/help' : '/settings',
    }
  } catch {
    return null
  }
}

export function safeEqual(left: string, right: string) {
  const a = Buffer.from(left)
  const b = Buffer.from(right)
  if (a.length !== b.length) {
    timingSafeEqual(a, a)
    return false
  }
  return timingSafeEqual(a, b)
}

export function checkOAuthState(input: {
  queryState: string | null
  cookieValue: string | null
  sessionUserId: string | null
}): { ok: true; userId: string; nextPath: OAuthNext } | { ok: false; error: 'sign_in' | 'state' } {
  if (!input.sessionUserId) return { ok: false, error: 'sign_in' }
  const cookie = unpackOAuthCookie(input.cookieValue)
  if (!input.queryState || !cookie) return { ok: false, error: 'state' }
  if (!safeEqual(input.queryState, cookie.state)) return { ok: false, error: 'state' }
  if (!safeEqual(cookie.userId, input.sessionUserId)) return { ok: false, error: 'state' }
  return { ok: true, userId: input.sessionUserId, nextPath: cookie.nextPath }
}

export function outlookAuthorizeUrl(input: { clientId: string; redirectUri: string; state: string }) {
  const url = new URL('https://login.microsoftonline.com/common/oauth2/v2.0/authorize')
  url.searchParams.set('client_id', input.clientId)
  url.searchParams.set('response_type', 'code')
  url.searchParams.set('redirect_uri', input.redirectUri)
  url.searchParams.set('response_mode', 'query')
  url.searchParams.set('scope', OAUTH_SCOPES)
  url.searchParams.set('state', input.state)
  url.searchParams.set('prompt', 'select_account')
  return url
}

function mailbox(profile: { mail?: unknown; userPrincipalName?: unknown }) {
  const mail = typeof profile.mail === 'string' ? profile.mail.trim() : ''
  const upn = typeof profile.userPrincipalName === 'string' ? profile.userPrincipalName.trim() : ''
  const chosen = mail.includes('@') ? mail : upn
  return chosen.includes('@') ? chosen : ''
}

export async function completeOutlookCallback(input: {
  queryState: string | null
  cookieValue: string | null
  sessionUserId: string | null
  code: string | null
  fetchImpl?: FetchLike
  now?: number
  env?: { clientId?: string; clientSecret?: string; redirectUri?: string }
}): Promise<
  | { ok: false; error: string }
  | {
      ok: true
      userId: string
      nextPath: OAuthNext
      accountEmail: string
      scopes: string
      expiresAt: string
      accessToken: string
      refreshToken: string | null
    }
> {
  const state = checkOAuthState(input)
  if (!state.ok) return state
  if (!input.code) return { ok: false, error: 'missing_code' }
  const clientId = input.env?.clientId ?? process.env.MICROSOFT_CLIENT_ID
  const clientSecret = input.env?.clientSecret ?? process.env.MICROSOFT_CLIENT_SECRET
  const redirectUri = input.env?.redirectUri ?? process.env.MICROSOFT_REDIRECT_URI
  if (!clientId || !clientSecret || !redirectUri) return { ok: false, error: 'not_configured' }

  const fetchImpl = input.fetchImpl ?? fetch
  const tokenResponse = await fetchImpl('https://login.microsoftonline.com/common/oauth2/v2.0/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: clientId,
      client_secret: clientSecret,
      code: input.code,
      redirect_uri: redirectUri,
      grant_type: 'authorization_code',
    }).toString(),
  })
  const tokens = await tokenResponse.json().catch(() => ({})) as {
    access_token?: string
    refresh_token?: string
    expires_in?: number
    scope?: string
  }
  if (!tokenResponse.ok || !tokens.access_token) return { ok: false, error: 'token_failed' }

  const profileResponse = await fetchImpl('https://graph.microsoft.com/v1.0/me?$select=mail,userPrincipalName', {
    headers: { Authorization: `Bearer ${tokens.access_token}` },
  })
  const profile = await profileResponse.json().catch(() => ({})) as { mail?: unknown; userPrincipalName?: unknown }
  const accountEmail = mailbox(profile)
  if (!profileResponse.ok || !accountEmail) return { ok: false, error: 'profile_failed' }

  const expiresIn = Number(tokens.expires_in || 3600)
  const now = input.now ?? Date.now()
  return {
    ok: true,
    userId: state.userId,
    nextPath: state.nextPath,
    accountEmail,
    scopes: tokens.scope || OAUTH_SCOPES,
    expiresAt: new Date(now + expiresIn * 1000).toISOString(),
    accessToken: tokens.access_token,
    refreshToken: tokens.refresh_token || null,
  }
}

export async function sendOutlookMail(input: {
  accessToken: string
  refreshToken: string | null
  expiresAt: string
  to: string
  subject: string
  body: string
  fetchImpl?: FetchLike
  now?: number
  env?: { clientId?: string; clientSecret?: string }
}) {
  const fetchImpl = input.fetchImpl ?? fetch
  const now = input.now ?? Date.now()
  let accessToken = input.accessToken
  let refreshToken = input.refreshToken
  let expiresAt = input.expiresAt
  let refreshed = false
  const expiresMs = Date.parse(expiresAt)
  if (!Number.isFinite(expiresMs) || expiresMs - now < 60_000) {
    const clientId = input.env?.clientId ?? process.env.MICROSOFT_CLIENT_ID
    const clientSecret = input.env?.clientSecret ?? process.env.MICROSOFT_CLIENT_SECRET
    if (!refreshToken || !clientId || !clientSecret) {
      return { ok: false as const, error: 'Outlook needs to be connected again before email can send.', accessToken, refreshToken, expiresAt, refreshed }
    }
    const refreshResponse = await fetchImpl('https://login.microsoftonline.com/common/oauth2/v2.0/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        client_id: clientId,
        client_secret: clientSecret,
        grant_type: 'refresh_token',
        refresh_token: refreshToken,
        scope: OAUTH_SCOPES,
      }).toString(),
    })
    const refreshedTokens = await refreshResponse.json().catch(() => ({})) as {
      access_token?: string
      refresh_token?: string
      expires_in?: number
    }
    if (!refreshResponse.ok || !refreshedTokens.access_token) {
      return { ok: false as const, error: 'Outlook needs to be connected again before email can send.', accessToken, refreshToken, expiresAt, refreshed }
    }
    accessToken = refreshedTokens.access_token
    refreshToken = refreshedTokens.refresh_token || refreshToken
    expiresAt = new Date(now + Number(refreshedTokens.expires_in || 3600) * 1000).toISOString()
    refreshed = true
  }

  const sendResponse = await fetchImpl('https://graph.microsoft.com/v1.0/me/sendMail', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      message: {
        subject: input.subject,
        body: { contentType: 'Text', content: input.body },
        toRecipients: [{ emailAddress: { address: input.to } }],
      },
      saveToSentItems: true,
    }),
  })
  if (!sendResponse.ok) {
    return {
      ok: false as const,
      error: 'Outlook did not send this email.',
      accessToken,
      refreshToken,
      expiresAt,
      refreshed,
    }
  }
  return { ok: true as const, accessToken, refreshToken, expiresAt, refreshed }
}
