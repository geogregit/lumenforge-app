import { NextResponse } from 'next/server'
import { WORKSPACE_COOKIE, adminClientOr503, currentUser, manageWorkspace } from '@/lib/access'

export async function POST(request: Request) {
  const body = await request.json().catch(() => ({}))
  const workspaceId = String(body.workspaceId || '')
  const { supabase, user } = await currentUser()
  if (!user) return NextResponse.json({ error: 'Sign in to continue.' }, { status: 401 })

  const { data: profile } = await supabase.from('profiles').select('is_platform_owner').eq('id', user.id).maybeSingle()
  const { data: member } = await supabase
    .from('workspace_members')
    .select('workspace_id')
    .eq('user_id', user.id)
    .eq('workspace_id', workspaceId)
    .maybeSingle()
  if (!profile?.is_platform_owner && !member) {
    return NextResponse.json({ error: 'That business is not available on your account.' }, { status: 403 })
  }

  const response = NextResponse.json({ ok: true })
  response.cookies.set(WORKSPACE_COOKIE, workspaceId, { httpOnly: true, sameSite: 'lax', path: '/' })
  return response
}

export async function PUT(request: Request) {
  const body = await request.json().catch(() => ({}))
  const workspaceId = String(body.workspaceId || '')
  const access = await manageWorkspace(workspaceId)
  if (!access.ok) return NextResponse.json({ error: access.message }, { status: access.status })
  const { admin, response } = adminClientOr503()
  if (!admin) return response

  const { error } = await admin
    .from('workspaces')
    .update({
      name: String(body.name || '').trim(),
      tagline: String(body.tagline || '').trim(),
      logo_on_dark: String(body.logoOnDark || ''),
      logo_on_light: String(body.logoOnLight || ''),
      color_brand: String(body.colorBrand || '#1F4B3A'),
      color_brand_foreground: String(body.colorBrandForeground || '#F8F5F0'),
      color_accent: String(body.colorAccent || '#C4A574'),
      color_canvas: String(body.colorCanvas || '#F4F1EB'),
      color_ink: String(body.colorInk || '#1C1917'),
    })
    .eq('id', workspaceId)
  if (error) return NextResponse.json({ error: error.message }, { status: 400 })
  return NextResponse.json({ ok: true })
}
