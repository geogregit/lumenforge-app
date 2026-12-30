import { NextResponse } from 'next/server'
import { adminClientOr503, currentUser, slugify } from '@/lib/access'

async function requireOwner() {
  const { supabase, user } = await currentUser()
  if (!user) return { ok: false as const, response: NextResponse.json({ error: 'Sign in to continue.' }, { status: 401 }) }
  const { data: profile } = await supabase.from('profiles').select('is_platform_owner').eq('id', user.id).maybeSingle()
  if (!profile?.is_platform_owner) {
    return { ok: false as const, response: NextResponse.json({ error: 'Only the platform owner can do that.' }, { status: 403 }) }
  }
  return { ok: true as const, supabase, user }
}

export async function GET() {
  const access = await requireOwner()
  if (!access.ok) return access.response
  const { data, error } = await access.supabase
    .from('workspaces')
    .select('id, name, slug, tagline, created_at, workspace_modules(module_key, enabled), workspace_members(role, user_id)')
    .order('name')
  if (error) return NextResponse.json({ error: error.message }, { status: 400 })
  return NextResponse.json({ workspaces: data || [] })
}

export async function POST(request: Request) {
  const access = await requireOwner()
  if (!access.ok) return access.response
  const body = await request.json().catch(() => ({}))
  const name = String(body.name || '').trim()
  const adminEmail = String(body.adminEmail || '').trim().toLowerCase()
  const inviteRole = body.role === 'member' ? 'member' : 'admin'

  if (body.workspaceId && adminEmail) {
    const { admin, response } = adminClientOr503()
    if (!admin) return response
    const token = crypto.randomUUID().replace(/-/g, '')
    await admin.from('workspace_invites').insert({
      workspace_id: String(body.workspaceId),
      email: adminEmail,
      role: inviteRole,
      token,
    })
    const { data: profile } = await admin.from('profiles').select('id').ilike('email', adminEmail).maybeSingle()
    if (profile?.id) {
      await admin.from('workspace_members').upsert({
        workspace_id: String(body.workspaceId),
        user_id: profile.id,
        role: inviteRole,
      })
      await admin.from('workspace_invites').update({ accepted_at: new Date().toISOString() }).eq('token', token)
    }
    return NextResponse.json({ inviteUrl: `/invite/${token}`, joined: Boolean(profile?.id) })
  }
  if (!name) return NextResponse.json({ error: 'Give the business a name.' }, { status: 400 })

  const { admin, response } = adminClientOr503()
  if (!admin) return response

  let slug = slugify(String(body.slug || name))
  const { data: existing } = await admin.from('workspaces').select('id').eq('slug', slug).maybeSingle()
  if (existing) slug = `${slug}-${Math.floor(Math.random() * 900 + 100)}`

  const { data: workspace, error } = await admin
    .from('workspaces')
    .insert({
      name,
      slug,
      tagline: 'The work apps your team uses, in one place.',
      logo_on_dark: '/allay-logo-white.png',
      logo_on_light: '/allay-logo-white.png',
    })
    .select('id, name, slug')
    .single()
  if (error || !workspace) return NextResponse.json({ error: error?.message || 'Could not add the workspace.' }, { status: 400 })

  await admin.from('workspace_modules').insert(
    ['booking', 'clients', 'import', 'routes', 'notifications'].map((module_key) => ({
      workspace_id: workspace.id,
      module_key,
      enabled: false,
    }))
  )

  let inviteUrl = ''
  if (adminEmail) {
    const token = crypto.randomUUID().replace(/-/g, '')
    await admin.from('workspace_invites').insert({
      workspace_id: workspace.id,
      email: adminEmail,
      role: 'admin',
      token,
    })
    const { data: profile } = await admin.from('profiles').select('id').ilike('email', adminEmail).maybeSingle()
    if (profile?.id) {
      await admin.from('workspace_members').upsert({ workspace_id: workspace.id, user_id: profile.id, role: 'admin' })
      await admin.from('workspace_invites').update({ accepted_at: new Date().toISOString() }).eq('token', token)
    }
    inviteUrl = `/invite/${token}`
  }

  return NextResponse.json({ workspace, inviteUrl })
}

export async function PATCH(request: Request) {
  const access = await requireOwner()
  if (!access.ok) return access.response
  const body = await request.json().catch(() => ({}))
  const workspaceId = String(body.workspaceId || '')
  const moduleKey = String(body.moduleKey || '')
  const enabled = Boolean(body.enabled)
  const { admin, response } = adminClientOr503()
  if (!admin) return response
  const { error } = await admin.from('workspace_modules').upsert({ workspace_id: workspaceId, module_key: moduleKey, enabled })
  if (error) return NextResponse.json({ error: error.message }, { status: 400 })
  return NextResponse.json({ ok: true })
}
