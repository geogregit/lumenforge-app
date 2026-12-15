import { sendOutlookMail } from '@/lib/microsoft-oauth'
import { createAdminSupabase } from '@/lib/supabase-server'
import { decryptToken, encryptToken, isEncryptedToken } from '@/lib/token-crypto'

export async function outlookStatus(userId: string) {
  const admin = createAdminSupabase()
  if (!admin) return { configured: false, connected: false, email: null as string | null }
  const { data, error } = await admin
    .from('user_tokens')
    .select('account_email, access_token')
    .eq('user_id', userId)
    .maybeSingle()
  if (error || !data || !isEncryptedToken(data.access_token)) return { configured: true, connected: false, email: null as string | null }
  return { configured: true, connected: true, email: (data.account_email as string | null) || null }
}

export async function disconnectOutlook(userId: string) {
  const admin = createAdminSupabase()
  if (!admin) return { ok: false as const, error: 'Email storage is not configured on the server.' }
  const { error } = await admin.from('user_tokens').delete().eq('user_id', userId)
  if (error) return { ok: false as const, error: 'Could not disconnect Outlook.' }
  return { ok: true as const }
}

export async function saveOutlookConnection(input: {
  userId: string
  accessToken: string
  refreshToken: string | null
  expiresAt: string
  accountEmail: string
  scopes: string
}) {
  const admin = createAdminSupabase()
  if (!admin) return { ok: false as const, error: 'not_configured' }
  const accessToken = encryptToken(input.accessToken)
  const refreshToken = input.refreshToken ? encryptToken(input.refreshToken) : null
  if (!accessToken || (input.refreshToken && !refreshToken)) return { ok: false as const, error: 'missing_encryption' }
  const { error } = await admin.from('user_tokens').upsert({
    user_id: input.userId,
    access_token: accessToken,
    refresh_token: refreshToken,
    expires_at: input.expiresAt,
    account_email: input.accountEmail,
    scopes: input.scopes,
    updated_at: new Date().toISOString(),
  }, { onConflict: 'user_id' })
  if (error) return { ok: false as const, error: 'db_failed' }
  return { ok: true as const }
}

export async function sendMailAsUser(userId: string, message: { to: string; subject: string; body: string }) {
  const admin = createAdminSupabase()
  if (!admin) return { ok: false as const, error: 'Email storage is not configured on the server.' }
  const { data } = await admin
    .from('user_tokens')
    .select('account_email, access_token, refresh_token, expires_at')
    .eq('user_id', userId)
    .maybeSingle()
  if (!data || !isEncryptedToken(data.access_token)) return { ok: false as const, error: 'Outlook is not connected, so this email was not sent.' }
  const accessToken = decryptToken(data.access_token)
  const refreshToken = decryptToken(data.refresh_token)
  if (!accessToken) return { ok: false as const, error: 'Outlook needs to be connected again before email can send.' }
  const result = await sendOutlookMail({
    accessToken,
    refreshToken,
    expiresAt: data.expires_at || new Date(0).toISOString(),
    to: message.to,
    subject: message.subject,
    body: message.body,
  })
  if (result.refreshed) {
    const nextAccess = encryptToken(result.accessToken)
    const nextRefresh = result.refreshToken ? encryptToken(result.refreshToken) : null
    if (nextAccess) {
      await admin.from('user_tokens').update({
        access_token: nextAccess,
        refresh_token: nextRefresh,
        expires_at: result.expiresAt,
        updated_at: new Date().toISOString(),
      }).eq('user_id', userId)
    }
  }
  if (!result.ok) return { ok: false as const, error: result.error }
  return { ok: true as const, from: (data.account_email as string | null) || 'your Outlook mailbox' }
}
