import { NextRequest, NextResponse } from 'next/server'
import { currentUser } from '@/lib/access'
import { OAUTH_COOKIE, completeOutlookCallback } from '@/lib/microsoft-oauth'
import { saveOutlookConnection } from '@/lib/outlook-mailbox'

function finish(request: NextRequest, path: string, code: string) {
  const response = NextResponse.redirect(new URL(`${path}?outlook=${code}`, request.url))
  response.cookies.set(OAUTH_COOKIE, '', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 0,
  })
  return response
}

export async function GET(request: NextRequest) {
  const { user } = await currentUser()
  const providerError = request.nextUrl.searchParams.get('error')
  const cookieValue = request.cookies.get(OAUTH_COOKIE)?.value ?? null
  if (providerError) {
    return finish(request, '/settings', 'denied')
  }

  const result = await completeOutlookCallback({
    queryState: request.nextUrl.searchParams.get('state'),
    cookieValue,
    sessionUserId: user?.id ?? null,
    code: request.nextUrl.searchParams.get('code'),
  })
  if (!result.ok) return finish(request, '/settings', result.error)

  const saved = await saveOutlookConnection({
    userId: result.userId,
    accessToken: result.accessToken,
    refreshToken: result.refreshToken,
    expiresAt: result.expiresAt,
    accountEmail: result.accountEmail,
    scopes: result.scopes,
  })
  if (!saved.ok) return finish(request, result.nextPath, saved.error)
  return finish(request, result.nextPath, 'connected')
}
