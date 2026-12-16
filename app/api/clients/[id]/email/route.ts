import { NextResponse } from 'next/server'
import { unlockedClient } from '@/lib/client-gate'
import { logClientContact } from '@/lib/contact-log'
import { sendMailAsUser } from '@/lib/outlook-mailbox'
import { createAdminSupabase } from '@/lib/supabase-server'

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params
  const access = await unlockedClient(id)
  if ('error' in access) return access.error
  const { supabase, user, client } = access
  const body = await request.json().catch(() => ({}))
  const subject = String(body.subject || '').trim()
  const text = String(body.text || '').trim()
  if (!subject || !text) return NextResponse.json({ error: 'Write a subject and a message first.' }, { status: 400 })
  if (subject.length > 200 || text.length > 8000) return NextResponse.json({ error: 'That message is too long.' }, { status: 400 })
  const to = String(client.email || '').trim()
  if (!to) return NextResponse.json({ error: 'This client has no email address.' }, { status: 400 })

  const sent = await sendMailAsUser(user.id, { to, subject, body: text })
  const admin = createAdminSupabase()
  await logClientContact(admin ?? supabase, {
    workspace_id: client.workspace_id,
    client_id: id,
    user_id: user.id,
    channel: 'email',
    status: sent.ok ? 'sent' : 'failed',
  })
  if (!sent.ok) return NextResponse.json({ ok: false, status: 'failed', error: sent.error }, { status: 502 })
  return NextResponse.json({ ok: true, status: 'sent', from: sent.from })
}
