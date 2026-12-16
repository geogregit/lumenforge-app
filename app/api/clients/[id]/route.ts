import { NextResponse } from 'next/server'
import { currentUser } from '@/lib/access'

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params
  const { supabase, user } = await currentUser()
  if (!user) return NextResponse.json({ error: 'Sign in to continue.' }, { status: 401 })

  const { data: unlock } = await supabase.from('profile_unlocks').select('expires_at').eq('user_id', user.id).maybeSingle()
  const open = Boolean(unlock && new Date(unlock.expires_at).getTime() > Date.now())
  if (!open) return NextResponse.json({ locked: true })

  const { data: client, error } = await supabase.from('Clients').select('*').eq('ID', id).maybeSingle()
  if (error || !client) return NextResponse.json({ error: 'Client not found.' }, { status: 404 })

  const [{ data: visits }, { data: documents }, contactQuery, noteQuery] = await Promise.all([
    supabase.from('appointments').select('id, visit_date, visit_time').eq('client_id', id).order('visit_date'),
    supabase.from('client_documents').select('id, file_name, created_at').eq('client_id', id).order('created_at', { ascending: false }),
    supabase.from('client_contacts').select('id, channel, status, created_at').eq('client_id', id).order('created_at', { ascending: false }).limit(8),
    supabase.from('visit_notes').select('id, visit_date, final_text, ai_used, author_id, created_at').eq('client_id', id).order('visit_date', { ascending: false }),
  ])
  let contacts = contactQuery.data || []
  if (contactQuery.error) {
    const fallback = await supabase.from('client_contacts').select('id, channel, created_at').eq('client_id', id).order('created_at', { ascending: false }).limit(8)
    contacts = (fallback.data || []).map((row) => ({ ...row, status: null }))
  }
  const notes = noteQuery.error ? [] : (noteQuery.data || [])

  return NextResponse.json({
    locked: false,
    client,
    visits: visits || [],
    documents: documents || [],
    contacts,
    notes,
    viewerId: user.id,
    unlocksUntil: unlock?.expires_at,
  })
}
