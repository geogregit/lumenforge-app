import { NextResponse } from 'next/server'
import { currentUser } from '@/lib/access'
import { logClientContact } from '@/lib/contact-log'

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params
  const body = await request.json().catch(() => ({}))
  const channel = body.channel === 'sms' ? 'sms' : 'email'
  const { supabase, user } = await currentUser()
  if (!user) return NextResponse.json({ error: 'Sign in to continue.' }, { status: 401 })
  const { data: unlock } = await supabase.from('profile_unlocks').select('expires_at').eq('user_id', user.id).maybeSingle()
  if (!unlock || new Date(unlock.expires_at).getTime() <= Date.now()) {
    return NextResponse.json({ error: 'Enter your password to open this profile.' }, { status: 403 })
  }
  const { data: client } = await supabase.from('Clients').select('workspace_id').eq('ID', id).maybeSingle()
  if (!client) return NextResponse.json({ error: 'Enter your password to open this profile.' }, { status: 403 })
  // Opening a mail or messages app is not the same as sending. The browser cannot claim "sent".
  const logged = await logClientContact(supabase, {
    workspace_id: client.workspace_id,
    client_id: id,
    user_id: user.id,
    channel,
    status: 'opened',
  })
  if (!logged.ok) return NextResponse.json({ error: 'Could not record that.' }, { status: 400 })
  return NextResponse.json({ ok: true, status: 'opened' })
}
