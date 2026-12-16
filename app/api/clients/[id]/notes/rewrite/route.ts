import { NextResponse } from 'next/server'
import { AI_OFF_MESSAGE, rewriteDraft } from '@/lib/ai'
import { unlockedClient } from '@/lib/client-gate'
import { textFromClientFile } from '@/lib/document-text'
import { createAdminSupabase } from '@/lib/supabase-server'

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params
  const access = await unlockedClient(id)
  if ('error' in access) return access.error
  const { supabase, user, client } = access
  const body = await request.json().catch(() => ({}))
  const draft = String(body.draft || '').trim()
  if (!draft) return NextResponse.json({ error: 'Write a note first.' }, { status: 400 })
  if (draft.length > 20000) return NextResponse.json({ error: 'That note is too long to rewrite.' }, { status: 400 })

  const { data: prior } = await supabase
    .from('visit_notes')
    .select('final_text')
    .eq('author_id', user.id)
    .eq('workspace_id', client.workspace_id)
    .order('created_at', { ascending: false })
    .limit(4)
  const examples = (prior || []).map((row) => String(row.final_text || '')).filter(Boolean)

  let documentsUsed = 0
  let documentNote = ''
  if (body.useDocuments === true) {
    const admin = createAdminSupabase()
    const { data: docs } = await supabase
      .from('client_documents')
      .select('file_name, storage_path')
      .eq('client_id', id)
      .eq('uploaded_by', user.id)
      .order('created_at', { ascending: false })
      .limit(8)
    const readable = (docs || []).filter((doc) => /\.(docx|pdf)$/i.test(doc.file_name)).slice(0, 2)
    if (!admin) {
      documentNote = 'File storage is not configured, so only your earlier notes were used for style.'
    } else {
      for (const doc of readable) {
        const downloaded = await admin.storage.from('client-documents').download(doc.storage_path)
        if (!downloaded.data) continue
        try {
          const bytes = new Uint8Array(await downloaded.data.arrayBuffer())
          const text = (await textFromClientFile(doc.file_name, bytes)).replace(/\s+/g, ' ').trim().slice(0, 2000)
          if (text) {
            examples.push(text)
            documentsUsed += 1
          }
        } catch {
          // Skip a file that cannot be read. Do not include its contents in the error.
        }
      }
      if (readable.length > 0 && documentsUsed === 0) {
        documentNote = 'Those files could not be read, so only your earlier notes were used for style.'
      }
    }
  }

  const rewritten = await rewriteDraft(draft, examples)
  if (!rewritten.ok) {
    const status = rewritten.error === AI_OFF_MESSAGE ? 503 : 502
    return NextResponse.json({ error: rewritten.error, documentsUsed }, { status })
  }
  return NextResponse.json({ text: rewritten.text, documentsUsed, documentNote })
}
