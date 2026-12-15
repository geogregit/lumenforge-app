import { cookies } from 'next/headers'
import { NextResponse } from 'next/server'
import { WORKSPACE_COOKIE, currentUser } from '@/lib/access'

export async function GET() {
  const { supabase, user, error } = await currentUser()
  if (error || !user) {
    return NextResponse.json({ user: null, workspace: null, workspaces: [], apps: [], categories: [], pins: [] })
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('is_platform_owner, email, full_name')
    .eq('id', user.id)
    .maybeSingle()

  const { data: memberships } = await supabase
    .from('workspace_members')
    .select('role, workspace_id, workspaces(id, name, slug, tagline, logo_on_dark, logo_on_light, color_brand, color_brand_foreground, color_accent, color_canvas, color_ink)')
    .eq('user_id', user.id)

  const rows: { role: string; workspaces: unknown }[] = [...(memberships || [])]
  if (profile?.is_platform_owner) {
    const { data } = await supabase
      .from('workspaces')
      .select('id, name, slug, tagline, logo_on_dark, logo_on_light, color_brand, color_brand_foreground, color_accent, color_canvas, color_ink')
    for (const workspace of data || []) {
      rows.push({ role: 'admin', workspaces: workspace })
    }
  }

  const combined = new Map<string, { role: string; workspace: Record<string, unknown> }>()
  for (const row of rows) {
    const related = Array.isArray(row.workspaces) ? row.workspaces[0] : row.workspaces
    const workspace = related as Record<string, unknown> | null
    if (!workspace || typeof workspace.id !== 'string') continue
    const existing = combined.get(workspace.id)
    const role = row.role === 'admin' || existing?.role === 'admin' ? 'admin' : 'member'
    combined.set(workspace.id, { role, workspace })
  }

  const cookieStore = await cookies()
  const preferred = cookieStore.get(WORKSPACE_COOKIE)?.value
  const chosen = (preferred && combined.get(preferred)) || combined.values().next().value || null

  if (!chosen) {
    return NextResponse.json({
      user: { id: user.id, email: user.email },
      isPlatformOwner: Boolean(profile?.is_platform_owner),
      workspace: null,
      workspaces: [],
      apps: [],
      categories: [],
      pins: [],
    })
  }

  const workspaceId = chosen.workspace.id as string
  const [{ data: modules }, { data: categories }, { data: apps }, { data: pins }] = await Promise.all([
    supabase.from('workspace_modules').select('module_key, enabled').eq('workspace_id', workspaceId),
    supabase.from('app_categories').select('id, name, description, sort_order').eq('workspace_id', workspaceId).order('sort_order'),
    supabase.from('workspace_apps_public').select('*').eq('workspace_id', workspaceId).order('sort_order'),
    supabase.from('app_pins').select('app_id').eq('user_id', user.id),
  ])

  return NextResponse.json({
    user: { id: user.id, email: user.email, name: profile?.full_name || '' },
    isPlatformOwner: Boolean(profile?.is_platform_owner),
    workspace: {
      ...chosen.workspace,
      role: profile?.is_platform_owner ? 'admin' : chosen.role,
      modules: (modules || []).filter((item) => item.enabled).map((item) => item.module_key),
    },
    workspaces: [...combined.values()].map((item) => ({
      id: item.workspace.id,
      name: item.workspace.name,
      slug: item.workspace.slug,
      role: item.role,
    })),
    apps: apps || [],
    categories: categories || [],
    pins: (pins || []).map((pin) => pin.app_id),
  })
}
