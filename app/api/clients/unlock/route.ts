import { NextResponse } from 'next/server'
import { currentUser } from '@/lib/access'
import { createAdminSupabase } from '@/lib/supabase-server'
import { PROFILE_UNLOCK_MS } from '@/lib/session'

export async function POST(request: Request) {
  const body = await request.json().catch(() => ({}))
  const password = String(body.password || '')
  const code = String(body.code || '').trim()
  const { supabase, user } = await currentUser()
  if (!user?.email) return NextResponse.json({ error: 'Sign in to continue.' }, { status: 401 })
  if (!password) return NextResponse.json({ error: 'Enter your password.' }, { status: 400 })

  const { error: passwordError } = await supabase.auth.signInWithPassword({
    email: user.email,
    password,
  })
  if (passwordError) return NextResponse.json({ error: 'That password is not correct.' }, { status: 401 })

  const { data: factors } = await supabase.auth.mfa.listFactors()
  const totp = factors?.totp?.find((factor) => factor.status === 'verified')
  if (totp && !code) return NextResponse.json({ needsCode: true })
  if (totp && code) {
    const { data: challenge, error: challengeError } = await supabase.auth.mfa.challenge({ factorId: totp.id })
    if (challengeError || !challenge) return NextResponse.json({ error: challengeError?.message || 'Could not start the authenticator check.' }, { status: 400 })
    const { error: verifyError } = await supabase.auth.mfa.verify({
      factorId: totp.id,
      challengeId: challenge.id,
      code,
    })
    if (verifyError) return NextResponse.json({ error: 'That authenticator code is not correct.' }, { status: 401 })
  }

  const admin = createAdminSupabase()
  if (!admin) return NextResponse.json({ error: 'The server is missing its private database key.' }, { status: 503 })
  const { error } = await admin.from('profile_unlocks').upsert({
    user_id: user.id,
    expires_at: new Date(Date.now() + PROFILE_UNLOCK_MS).toISOString(),
  })
  if (error) return NextResponse.json({ error: error.message }, { status: 400 })
  return NextResponse.json({ ok: true, minutes: PROFILE_UNLOCK_MS / 60000 })
}
