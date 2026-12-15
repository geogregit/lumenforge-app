import { NextResponse } from 'next/server'
import { currentUser } from '@/lib/access'
import { createAdminSupabase } from '@/lib/supabase-server'

async function unlocked() {
  const { supabase, user } = await currentUser()
  if (!user) return { error: NextResponse.json({ error: 'Sign in to continue.' }, { status: 401 }) }
  const { data: unlock } = await supabase.from('profile_unlocks').select('expires_at').eq('user_id', user.id).maybeSingle()
  if (!unlock || new Date(unlock.expires_at).getTime() <= Date.now()) {
    return { error: NextResponse.json({ error: 'Enter your password to open this profile.' }, { status: 403 }) }
  }
  return { supabase }
}

export async function GET(_request: Request, context: { params: Promise<{ id: string; docId: string }> }) {
  const { id, docId } = await context.params
  const access = await unlocked()
  if ('error' in access) return access.error
  const { data: doc } = await access.supabase.from('client_documents').select('storage_path, file_name').eq('id', docId).eq('client_id', id).maybeSingle()
  if (!doc) return NextResponse.json({ error: 'File not found.' }, { status: 404 })
  const admin = createAdminSupabase()
  if (!admin) return NextResponse.json({ error: 'File storage is not configured.' }, { status: 503 })
  const { data, error } = await admin.storage.from('client-documents').createSignedUrl(doc.storage_path, 60)
  if (error || !data?.signedUrl) return NextResponse.json({ error: error?.message || 'Could not open the file.' }, { status: 400 })
  return NextResponse.redirect(data.signedUrl)
}

export async function DELETE(_request: Request, context: { params: Promise<{ id: string; docId: string }> }) {
  const { id, docId } = await context.params
  const access = await unlocked()
  if ('error' in access) return access.error
  const { data: doc } = await access.supabase.from('client_documents').select('storage_path').eq('id', docId).eq('client_id', id).maybeSingle()
  if (!doc) return NextResponse.json({ error: 'File not found.' }, { status: 404 })
  const admin = createAdminSupabase()
  if (!admin) return NextResponse.json({ error: 'File storage is not configured.' }, { status: 503 })
  await admin.storage.from('client-documents').remove([doc.storage_path])
  const { error } = await admin.from('client_documents').delete().eq('id', docId)
  if (error) return NextResponse.json({ error: error.message }, { status: 400 })
  return NextResponse.json({ ok: true })
}
