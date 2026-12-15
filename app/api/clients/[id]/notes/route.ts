import { NextResponse } from 'next/server'
import { unlockedClient } from '@/lib/client-gate'

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params
  const access = await unlockedClient(id)
  if ('error' in access) return access.error
  const { supabase, user, client } = access
  const body = await request.json().catch(() => ({}))
  const visitDate = String(body.visitDate || '')
  const rawText = String(body.rawText || '').trim()
  const finalText = String(body.finalText || '').trim()
  const aiUsed = body.aiUsed === true
  const appointmentId = body.appointmentId ? String(body.appointmentId) : null
  if (!/^\d{4}-\d{2}-\d{2}$/.test(visitDate)) return NextResponse.json({ error: 'Choose the visit date.' }, { status: 400 })
  if (!finalText) return NextResponse.json({ error: 'Write a note before saving.' }, { status: 400 })
  if (finalText.length > 20000 || rawText.length > 20000) return NextResponse.json({ error: 'That note is too long to save.' }, { status: 400 })

  if (appointmentId) {
    const { data: appointment } = await supabase.from('appointments').select('id').eq('id', appointmentId).eq('client_id', id).maybeSingle()
    if (!appointment) return NextResponse.json({ error: 'That visit is not on this client.' }, { status: 400 })
  }

  const { data, error } = await supabase.from('visit_notes').insert({
    workspace_id: client.workspace_id,
    client_id: id,
    author_id: user.id,
    appointment_id: appointmentId,
    visit_date: visitDate,
    raw_text: rawText || finalText,
    final_text: finalText,
    ai_used: aiUsed,
  }).select('id, visit_date, final_text, ai_used, author_id, created_at').single()
  if (error) return NextResponse.json({ error: 'Could not save the note.' }, { status: 400 })
  return NextResponse.json({ note: data })
}
