import { NextResponse } from 'next/server'
import { unlockedClient } from '@/lib/client-gate'
import { logClientContact } from '@/lib/contact-log'
import { sendMailAsUser } from '@/lib/outlook-mailbox'
import { sendSms, smsCredentials, TEXTING_OFF } from '@/lib/sms'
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

  const alsoText = body.alsoText !== false
  const sent = await sendMailAsUser(user.id, { to, subject, body: text })
  const admin = createAdminSupabase()
  const db = admin ?? supabase
  await logClientContact(db, {
    workspace_id: client.workspace_id,
    client_id: id,
    user_id: user.id,
    channel: 'email',
    status: sent.ok ? 'sent' : 'failed',
  })
  if (!sent.ok) return NextResponse.json({ ok: false, status: 'failed', error: sent.error }, { status: 502 })

  let textResult: { status: 'sent' | 'failed' | 'skipped'; detail: string } = {
    status: 'skipped',
    detail: 'No text was sent with this email.',
  }
  const phone = String(client.phone || '').trim()
  if (alsoText && phone) {
    if (!smsCredentials().configured) {
      textResult = { status: 'skipped', detail: TEXTING_OFF }
    } else {
      const sms = await sendSms(phone, text)
      textResult = sms.ok
        ? { status: 'sent', detail: 'Text sent.' }
        : { status: 'failed', detail: sms.error || 'The text was not sent.' }
      await logClientContact(db, {
        workspace_id: client.workspace_id,
        client_id: id,
        user_id: user.id,
        channel: 'sms',
        status: sms.ok ? 'sent' : 'failed',
      })
    }
  }
  return NextResponse.json({ ok: true, status: 'sent', from: sent.from, text: textResult })
}
