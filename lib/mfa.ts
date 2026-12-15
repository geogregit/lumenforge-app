import type { SupabaseClient } from '@supabase/supabase-js'
import { business } from '@/config/business'

type EnrollResult =
  | { ok: true; id: string; qr: string; secret: string }
  | { ok: false; message: string }

/** Drop leftover unverified authenticator factors, then start a fresh enrollment. */
export async function enrollAuthenticator(supabase: SupabaseClient): Promise<EnrollResult> {
  const listed = await supabase.auth.mfa.listFactors()
  if (listed.error) return { ok: false, message: listed.error.message }

  const stale = (listed.data?.all ?? []).filter((factor) => factor.factor_type === 'totp' && factor.status !== 'verified')
  for (const factor of stale) {
    const removed = await supabase.auth.mfa.unenroll({ factorId: factor.id })
    if (removed.error) return { ok: false, message: removed.error.message }
  }

  const enrolled = await supabase.auth.mfa.enroll({
    factorType: 'totp',
    friendlyName: 'Authenticator',
    issuer: business.name,
  })
  if (enrolled.error || !enrolled.data || enrolled.data.type !== 'totp') {
    return { ok: false, message: enrolled.error?.message || 'Authenticator setup is not enabled for this project yet.' }
  }

  return {
    ok: true,
    id: enrolled.data.id,
    qr: enrolled.data.totp.qr_code,
    secret: enrolled.data.totp.secret,
  }
}
