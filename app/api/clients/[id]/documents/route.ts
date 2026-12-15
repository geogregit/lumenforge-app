import { NextResponse } from 'next/server'
import { currentUser } from '@/lib/access'
import { createAdminSupabase } from '@/lib/supabase-server'

async function gate(id: string) {
  const { supabase, user } = await currentUser()
  if (!user) return { error: NextResponse.json({ error: 'Sign in to continue.' }, { status: 401 }) }
  const { data: unlock } = await supabase.from('profile_unlocks').select('expires_at').eq('user_id', user.id).maybeSingle()
  if (!unlock || new Date(unlock.expires_at).getTime() <= Date.now()) {
    return { error: NextResponse.json({ error: 'Enter your password to open this profile.' }, { status: 403 }) }
  }
  const { data: client } = await supabase.from('Clients').select('ID, workspace_id').eq('ID', id).maybeSingle()
  if (!client) return { error: NextResponse.json({ error: 'Client not found.' }, { status: 404 }) }
  return { supabase, user, client }
}

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params
  const access = await gate(id)
  if ('error' in access && access.error) return access.error
  const { user, client } = access
  const form = await request.formData()
  const file = form.get('file')
  if (!(file instanceof File)) return NextResponse.json({ error: 'Choose a file.' }, { status: 400 })
  if (file.size > 10 * 1024 * 1024) return NextResponse.json({ error: 'Files must be 10 MB or smaller.' }, { status: 400 })

  const admin = createAdminSupabase()
  if (!admin) return NextResponse.json({ error: 'File storage is not configured on the server.' }, { status: 503 })
  const docId = crypto.randomUUID()
  const safeName = file.name.replace(/[^\w.\- ]+/g, '_')
  const storagePath = `${client.workspace_id}/${id}/${docId}/${safeName}`
  const bytes = new Uint8Array(await file.arrayBuffer())
  const { error: uploadError } = await admin.storage.from('client-documents').upload(storagePath, bytes, {
    contentType: file.type || 'application/octet-stream',
    upsert: false,
  })
  if (uploadError) return NextResponse.json({ error: uploadError.message }, { status: 400 })

  const { error } = await admin.from('client_documents').insert({
    id: docId,
    workspace_id: client.workspace_id,
    client_id: id,
    file_name: file.name,
    storage_path: storagePath,
    uploaded_by: user.id,
  })
  if (error) return NextResponse.json({ error: error.message }, { status: 400 })
  return NextResponse.json({ ok: true })
}
