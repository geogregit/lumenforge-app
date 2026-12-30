import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'
import { allowsSignedOut, isLegalPublicPath } from './lib/public-routes'

export async function middleware(request: NextRequest) {
  if (isLegalPublicPath(request.nextUrl.pathname)) {
    return NextResponse.next({ request })
  }

  const response = NextResponse.next({ request })

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() { return request.cookies.getAll() },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value, options }) => {
            response.cookies.set(name, value, options)
          })
        },
      },
    }
  )

  let user = null
  try {
    const result = await supabase.auth.getUser()
    user = result.data.user
  } catch {
    const login = new URL('/login', request.url)
    login.searchParams.set('error', 'unreachable')
    if (!allowsSignedOut(request.nextUrl.pathname)) {
      return NextResponse.redirect(login)
    }
    return response
  }

  if (!user && !allowsSignedOut(request.nextUrl.pathname)) {
    const login = new URL('/login', request.url)
    login.searchParams.set('next', request.nextUrl.pathname)
    return NextResponse.redirect(login)
  }

  return response
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|manifest.json|manifest.webmanifest|allay-wake-worklet.js|.*\\.(?:png|svg|jpg|jpeg|gif|webp|ico|js)$).*)'],
}
