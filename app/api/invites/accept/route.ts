import { NextResponse } from 'next/server'
import { adminClientOr503, currentUser } from '@/lib/access'

export async function POST(request: Request) {
  const body = await request.json().catch(() => ({}))
  const token = String(body.token || '')
  const { user } = await currentUser()
  if (!user?.email) return NextResponse.json({ error: 'Sign in with the invited email first.' }, { status: 401 })
  const { admin, response } = adminClientOr503()
  if (!admin) return response
  const { data: invite } = await admin.from('workspace_invites').select('workspace_id, email, role, accepted_at').eq('token', token).maybeSingle()
  if (!invite) return NextResponse.json({ error: 'That invite was not found.' }, { status: 404 })
  if (invite.email.toLowerCase() !== user.email.toLowerCase()) {
    return NextResponse.json({ error: `Sign in as ${invite.email} to accept this invite.` }, { status: 403 })
  }
  const { error } = await admin.from('workspace_members').upsert({
    workspace_id: invite.workspace_id,
    user_id: user.id,
    role: invite.role,
  })
  if (error) return NextResponse.json({ error: error.message }, { status: 400 })
  await admin.from('workspace_invites').update({ accepted_at: new Date().toISOString() }).eq('token', token)
  return NextResponse.json({ workspaceId: invite.workspace_id })
}
