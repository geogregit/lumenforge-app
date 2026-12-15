import { NextResponse } from 'next/server'
import { currentUser } from '@/lib/access'

export async function unlockedClient(id: string) {
  const { supabase, user } = await currentUser()
  if (!user) return { error: NextResponse.json({ error: 'Sign in to continue.' }, { status: 401 }) }
  const { data: unlock } = await supabase.from('profile_unlocks').select('expires_at').eq('user_id', user.id).maybeSingle()
  if (!unlock || new Date(unlock.expires_at).getTime() <= Date.now()) {
    return { error: NextResponse.json({ error: 'Enter your password to open this profile.' }, { status: 403 }) }
  }
  const { data: client } = await supabase.from('Clients').select('ID, workspace_id, name, email, phone').eq('ID', id).maybeSingle()
  if (!client) return { error: NextResponse.json({ error: 'Client not found.' }, { status: 404 }) }
  return { supabase, user, client }
}
