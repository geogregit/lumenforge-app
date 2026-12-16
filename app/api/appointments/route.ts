import { NextResponse } from 'next/server'
import { currentUser } from '@/lib/access'
import { bookAppointment, bookingAccessError, parseConfirmation } from '@/lib/booking'
import { logClientContact } from '@/lib/contact-log'
import { outlookStatus, sendMailAsUser } from '@/lib/outlook-mailbox'
import { sendSms, smsCredentials } from '@/lib/sms'
import { createAdminSupabase } from '@/lib/supabase-server'

export async function POST(request: Request) {
  const body = await request.json().catch(() => ({}))
  const workspaceId = String(body.workspaceId || '')
  const clientId = String(body.clientId || '')
  const date = String(body.date || '')
  const time = String(body.time || '')
  const confirmation = parseConfirmation(body.confirmation)
  if (!clientId || !date || !time || !confirmation) {
    return NextResponse.json({ saved: false, error: 'Choose a client, date, time, and how to confirm.' }, { status: 400 })
  }

  const { supabase, user } = await currentUser()
  const { data: profile } = user
    ? await supabase.from('profiles').select('is_platform_owner, full_name').eq('id', user.id).maybeSingle()
    : { data: null }
  const { data: member } = user
    ? await supabase.from('workspace_members').select('role').eq('workspace_id', workspaceId).eq('user_id', user.id).maybeSingle()
    : { data: null }
  const { data: client } = user
    ? await supabase.from('Clients').select('ID, name, email, phone, workspace_id').eq('ID', clientId).maybeSingle()
    : { data: null }
  const accessError = bookingAccessError({
    userId: user?.id ?? null,
    member: Boolean(member) || Boolean(profile?.is_platform_owner),
    clientWorkspaceId: client?.workspace_id ?? null,
    workspaceId,
  })
  if (accessError) return NextResponse.json({ saved: false, error: accessError.error }, { status: accessError.status })
  if (!user || !client) return NextResponse.json({ saved: false, error: 'Client not found.' }, { status: 404 })

  const { data: workspace } = await supabase.from('workspaces').select('name').eq('id', workspaceId).maybeSingle()
  const admin = createAdminSupabase()
  const result = await bookAppointment({
    client: {
      name: client.name || '',
      email: client.email,
      phone: client.phone,
    },
    businessName: workspace?.name || '',
    senderName: profile?.full_name || '',
    date,
    timeLabel: String(body.timeLabel || time),
    confirmation,
  }, {
    insert: async () => {
      const { data, error } = await supabase.from('appointments').insert({
        workspace_id: workspaceId,
        client_id: clientId,
        visit_date: date,
        visit_time: time,
      }).select('id').single()
      if (error || !data) return { error: error?.message || 'Could not save the appointment.' }
      return { id: data.id }
    },
    outlook: async () => {
      const status = await outlookStatus(user.id)
      return {
        connected: status.connected,
        from: status.email || undefined,
        send: async (message: { to: string; subject: string; body: string }) => {
          const sent = await sendMailAsUser(user.id, message)
          if (!sent.ok) return { ok: false as const, error: sent.error }
          return { ok: true as const }
        },
      }
    },
    texting: async () => ({
      configured: smsCredentials().configured,
      send: async (to: string, textBody: string) => {
        const sent = await sendSms(to, textBody)
        if (!sent.ok) return { ok: false as const, error: sent.error }
        return { ok: true as const }
      },
    }),
    log: async (entry) => {
      const db = admin ?? supabase
      await logClientContact(db, {
        workspace_id: workspaceId,
        client_id: clientId,
        user_id: user.id,
        channel: entry.channel,
        status: entry.status,
      })
    },
  })

  return NextResponse.json(result, { status: result.saved ? 200 : 400 })
}
