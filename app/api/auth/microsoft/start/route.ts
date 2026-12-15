import { NextRequest, NextResponse } from 'next/server'
import { currentUser } from '@/lib/access'
import {
  OAUTH_COOKIE,
  OAUTH_MAX_AGE_SECONDS,
  createOAuthState,
  outlookAuthorizeUrl,
  packOAuthCookie,
  type OAuthNext,
} from '@/lib/microsoft-oauth'
import { tokenEncryptionKey } from '@/lib/token-crypto'

function returnPath(value: string | null): OAuthNext {
  return value === '/help' ? '/help' : '/settings'
}

export async function GET(request: NextRequest) {
  const nextPath = returnPath(request.nextUrl.searchParams.get('next'))
  const { user } = await currentUser()
  if (!user) {
    const login = new URL('/login', request.url)
    login.searchParams.set('next', nextPath)
    return NextResponse.redirect(login)
  }

  const clientId = process.env.MICROSOFT_CLIENT_ID
  const redirectUri = process.env.MICROSOFT_REDIRECT_URI
  if (!clientId || !redirectUri || !process.env.MICROSOFT_CLIENT_SECRET) {
    return NextResponse.redirect(new URL(`${nextPath}?outlook=missing_app`, request.url))
  }
  if (!tokenEncryptionKey()) {
    return NextResponse.redirect(new URL(`${nextPath}?outlook=missing_encryption`, request.url))
  }

  const state = createOAuthState()
  const response = NextResponse.redirect(outlookAuthorizeUrl({ clientId, redirectUri, state }))
  response.cookies.set(OAUTH_COOKIE, packOAuthCookie({ state, userId: user.id, nextPath }), {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: OAUTH_MAX_AGE_SECONDS,
  })
  return response
}
