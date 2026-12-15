import { NextResponse } from 'next/server'
import { createAdminSupabase, createServerSupabase } from '@/lib/supabase-server'

export const WORKSPACE_COOKIE = 'aa_workspace'

export async function currentUser() {
  const supabase = await createServerSupabase()
  const { data, error } = await supabase.auth.getUser()
  return { supabase, user: data.user, error }
}

export async function manageWorkspace(workspaceId: string) {
  const { supabase, user } = await currentUser()
  if (!user) return { ok: false as const, status: 401, message: 'Sign in to continue.' }
  const { data: profile } = await supabase.from('profiles').select('is_platform_owner, email').eq('id', user.id).maybeSingle()
  if (profile?.is_platform_owner) {
    return { ok: true as const, supabase, user, owner: true, email: profile.email as string | null }
  }
  const { data: member } = await supabase
    .from('workspace_members')
    .select('role')
    .eq('workspace_id', workspaceId)
    .eq('user_id', user.id)
    .maybeSingle()
  if (member?.role === 'admin') {
    return { ok: true as const, supabase, user, owner: false, email: profile?.email ?? null }
  }
  return { ok: false as const, status: 403, message: 'You need to be an admin of this business to do that.' }
}

export function adminClientOr503() {
  const admin = createAdminSupabase()
  if (!admin) {
    return {
      admin: null,
      response: NextResponse.json(
        { error: 'The server is missing its private database key. Add SUPABASE_SERVICE_ROLE_KEY on the server. It is never sent to the browser.' },
        { status: 503 }
      ),
    }
  }
  return { admin, response: null }
}

export function slugify(name: string) {
  const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 48)
  return slug || 'business'
}
