import { NextResponse } from 'next/server'
import { adminClientOr503, currentUser, manageWorkspace } from '@/lib/access'

export async function DELETE(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params
  const { admin, response } = adminClientOr503()
  if (!admin) return response
  const { data: app } = await admin.from('workspace_apps').select('workspace_id').eq('id', id).maybeSingle()
  if (!app) return NextResponse.json({ error: 'That app was not found.' }, { status: 404 })
  const access = await manageWorkspace(app.workspace_id)
  if (!access.ok) return NextResponse.json({ error: access.message }, { status: access.status })
  const { error } = await admin.from('workspace_apps').delete().eq('id', id)
  if (error) return NextResponse.json({ error: error.message }, { status: 400 })
  return NextResponse.json({ ok: true })
}

export async function POST(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params
  const { supabase, user } = await currentUser()
  if (!user) return NextResponse.json({ error: 'Sign in to continue.' }, { status: 401 })
  const { data: existing } = await supabase.from('app_pins').select('app_id').eq('app_id', id).eq('user_id', user.id).maybeSingle()
  if (existing) {
    const { error } = await supabase.from('app_pins').delete().eq('app_id', id).eq('user_id', user.id)
    if (error) return NextResponse.json({ error: error.message }, { status: 400 })
    return NextResponse.json({ pinned: false })
  }
  const { error } = await supabase.from('app_pins').insert({ app_id: id, user_id: user.id })
  if (error) return NextResponse.json({ error: error.message }, { status: 400 })
  return NextResponse.json({ pinned: true })
}
