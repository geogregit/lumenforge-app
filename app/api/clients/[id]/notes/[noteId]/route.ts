import { NextResponse } from 'next/server'
import { unlockedClient } from '@/lib/client-gate'

async function ownNote(id: string, noteId: string) {
  const access = await unlockedClient(id)
  if ('error' in access) return access
  const { data: note } = await access.supabase
    .from('visit_notes')
    .select('id, author_id')
    .eq('id', noteId)
    .eq('client_id', id)
    .maybeSingle()
  if (!note) return { error: NextResponse.json({ error: 'Note not found.' }, { status: 404 }) }
  if (note.author_id !== access.user.id) {
    return { error: NextResponse.json({ error: 'You can only change your own notes.' }, { status: 403 }) }
  }
  return access
}

export async function PATCH(request: Request, context: { params: Promise<{ id: string; noteId: string }> }) {
  const { id, noteId } = await context.params
  const access = await ownNote(id, noteId)
  if ('error' in access) return access.error
  const body = await request.json().catch(() => ({}))
  const finalText = String(body.finalText || '').trim()
  const visitDate = body.visitDate ? String(body.visitDate) : ''
  if (!finalText) return NextResponse.json({ error: 'Write a note before saving.' }, { status: 400 })
  if (finalText.length > 20000) return NextResponse.json({ error: 'That note is too long to save.' }, { status: 400 })
  if (visitDate && !/^\d{4}-\d{2}-\d{2}$/.test(visitDate)) {
    return NextResponse.json({ error: 'Choose the visit date.' }, { status: 400 })
  }
  const changes: { final_text: string; updated_at: string; visit_date?: string } = {
    final_text: finalText,
    updated_at: new Date().toISOString(),
  }
  if (visitDate) changes.visit_date = visitDate
  const { data, error } = await access.supabase
    .from('visit_notes')
    .update(changes)
    .eq('id', noteId)
    .eq('client_id', id)
    .eq('author_id', access.user.id)
    .select('id, visit_date, final_text, ai_used, author_id, created_at')
    .maybeSingle()
  if (error || !data) return NextResponse.json({ error: 'Could not save the note.' }, { status: 400 })
  return NextResponse.json({ note: data })
}

export async function DELETE(_request: Request, context: { params: Promise<{ id: string; noteId: string }> }) {
  const { id, noteId } = await context.params
  const access = await ownNote(id, noteId)
  if ('error' in access) return access.error
  const { error } = await access.supabase
    .from('visit_notes')
    .delete()
    .eq('id', noteId)
    .eq('client_id', id)
    .eq('author_id', access.user.id)
  if (error) return NextResponse.json({ error: 'Could not delete the note.' }, { status: 400 })
  return NextResponse.json({ ok: true })
}
