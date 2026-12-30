'use client'

import { useState } from 'react'
import { Button, EmptyState, TextArea, TextField } from '@/components/ui'

export type VisitNote = {
  id: string
  visit_date: string
  final_text: string
  ai_used: boolean
  author_id?: string
  created_at: string
}

type RewriteResult = { text?: string; error?: string; documentNote?: string }

async function rewriteOnServer(clientId: string, draft: string, useDocuments: boolean): Promise<RewriteResult> {
  const response = await fetch(`/api/clients/${clientId}/notes/rewrite`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ draft, useDocuments }),
  })
  const data = await response.json().catch(() => ({}))
  if (!response.ok) return { error: data.error || 'The rewrite could not be completed. You can still save the note as you wrote it.' }
  return { text: data.text, documentNote: data.documentNote }
}

export default function VisitNotes({
  clientId,
  notes,
  viewerId,
  onSaved,
  rewriteNote,
}: {
  clientId: string
  notes: VisitNote[]
  viewerId?: string
  onSaved: () => void
  rewriteNote?: (draft: string, useDocuments: boolean) => Promise<RewriteResult>
}) {
  const today = new Date().toISOString().slice(0, 10)
  const [visitDate, setVisitDate] = useState(today)
  const [draft, setDraft] = useState('')
  const [useDocuments, setUseDocuments] = useState(false)
  const [review, setReview] = useState<string | null>(null)
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState('')
  const [editingId, setEditingId] = useState('')
  const [editText, setEditText] = useState('')

  async function rewrite() {
    if (!draft.trim()) {
      setNotice('Write a note first.')
      return
    }
    setBusy('rewrite')
    setNotice('')
    const result = await (rewriteNote || ((text, docs) => rewriteOnServer(clientId, text, docs)))(draft, useDocuments)
    setBusy('')
    if (result.error || !result.text) {
      setReview(null)
      setNotice(result.error || 'The rewrite could not be completed. You can still save the note as you wrote it.')
      return
    }
    setReview(result.text)
    setNotice(result.documentNote || '')
  }

  function discard() {
    setReview(null)
    setNotice('Rewrite discarded. Your draft is still here.')
  }

  async function save(finalText: string, aiUsed: boolean) {
    setBusy('save')
    setNotice('')
    const response = await fetch(`/api/clients/${clientId}/notes`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        visitDate,
        rawText: draft,
        finalText,
        aiUsed,
      }),
    })
    const data = await response.json().catch(() => ({}))
    setBusy('')
    if (!response.ok) {
      setNotice(data.error || 'Could not save the note.')
      return
    }
    setDraft('')
    setReview(null)
    setNotice('Note saved.')
    onSaved()
  }

  async function saveEdit(noteId: string) {
    setBusy('edit')
    setNotice('')
    const response = await fetch(`/api/clients/${clientId}/notes/${noteId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ finalText: editText.trim() }),
    })
    const data = await response.json().catch(() => ({}))
    setBusy('')
    if (!response.ok) {
      setNotice(data.error || 'Could not save the note.')
      return
    }
    setEditingId('')
    setEditText('')
    setNotice('Note saved.')
    onSaved()
  }

  async function remove(noteId: string) {
    if (!confirm('Delete this note?')) return
    setBusy('delete')
    setNotice('')
    const response = await fetch(`/api/clients/${clientId}/notes/${noteId}`, { method: 'DELETE' })
    const data = await response.json().catch(() => ({}))
    setBusy('')
    if (!response.ok) {
      setNotice(data.error || 'Could not delete the note.')
      return
    }
    setNotice('Note deleted.')
    onSaved()
  }

  return (
    <section id="visit-notes" className="mb-6 rounded-2xl border border-[rgba(56,189,248,0.28)] bg-[rgba(8,18,34,0.82)] p-6 shadow-sm">
      <h2 className="font-sans text-xl font-semibold text-ink">Visit notes</h2>
        <p className="mt-1 text-sm text-[#8ba7c7]">Write what happened, then save it. A rewrite is only a suggestion until you accept it.</p>
        <p className="mt-2 text-sm text-[#8ba7c7]">Rewrite sends this note to an outside AI service so it can match your writing. Nothing is saved until you accept a suggestion.</p>
      <div className="mt-4 space-y-3">
        <TextField label="Visit date" type="date" value={visitDate} onChange={(event) => setVisitDate(event.target.value)} />
        <TextArea id="visit-note-draft" label="Note" value={draft} onChange={(event) => setDraft(event.target.value)} rows={5} placeholder="What did you cover on this visit?" />
        <label className="flex items-start gap-2 text-sm text-[#8ba7c7]">
          <input type="checkbox" className="mt-1" checked={useDocuments} onChange={(event) => setUseDocuments(event.target.checked)} />
          <span>Also use Word or PDF files I uploaded for this client as style examples. Only my files are used, and nothing is saved until I accept it.</span>
        </label>
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="secondary" onClick={rewrite} disabled={busy !== ''}>{busy === 'rewrite' ? 'Rewriting…' : 'Rewrite'}</Button>
          {review === null && (
            <Button type="button" onClick={() => save(draft.trim(), false)} disabled={busy !== '' || !draft.trim()}>Save note</Button>
          )}
        </div>
      </div>

      {review !== null && (
        <div className="mt-4 rounded-xl border border-brand/20 bg-canvas p-4">
          <h3 className="font-sans text-lg text-ink">Suggested rewrite</h3>
          <p className="mt-1 text-sm text-[#8ba7c7]">Edit it if you want. It is not saved until you use it.</p>
          <TextArea aria-label="Suggested rewrite" className="mt-3" rows={6} value={review} onChange={(event) => setReview(event.target.value)} />
          <div className="mt-3 flex flex-wrap gap-2">
            <Button type="button" onClick={() => save(review.trim(), true)} disabled={busy !== '' || !review.trim()}>{busy === 'save' ? 'Saving…' : 'Use this note'}</Button>
            <Button type="button" variant="secondary" onClick={discard} disabled={busy !== ''}>Discard rewrite</Button>
          </div>
        </div>
      )}

      {notice && <p className="mt-3 text-sm text-[#8ba7c7]" role="status">{notice}</p>}

      <div className="mt-6">
        {notes.length === 0 ? (
          <EmptyState action={<Button type="button" onClick={() => document.getElementById('visit-note-draft')?.focus()}>Write a note</Button>}>
            No visit notes yet. Write a note from your last check-in.
          </EmptyState>
        ) : (
          <ul className="space-y-3">
            {notes.map((note) => {
              const mine = Boolean(viewerId && note.author_id === viewerId)
              return (
                <li key={note.id} className="rounded-xl border border-[rgba(56,189,248,0.28)] p-3">
                  <div className="flex items-start justify-between gap-3">
                    <p className="text-sm font-medium text-ink">{note.visit_date}{note.ai_used ? ' · rewritten, then saved' : ''}</p>
                    {mine && editingId !== note.id && (
                      <div className="flex gap-3 text-sm">
                        <button type="button" className="text-brand" onClick={() => { setEditingId(note.id); setEditText(note.final_text) }}>Edit</button>
                        <button type="button" className="text-red-600" onClick={() => remove(note.id)} disabled={busy !== ''}>Delete</button>
                      </div>
                    )}
                  </div>
                  {editingId === note.id ? (
                    <div className="mt-2 space-y-2">
                      <TextArea aria-label="Edit note" rows={4} value={editText} onChange={(event) => setEditText(event.target.value)} />
                      <div className="flex gap-2">
                        <Button type="button" onClick={() => saveEdit(note.id)} disabled={busy !== '' || !editText.trim()}>{busy === 'edit' ? 'Saving…' : 'Save'}</Button>
                        <Button type="button" variant="secondary" onClick={() => setEditingId('')}>Cancel</Button>
                      </div>
                    </div>
                  ) : (
                    <p className="mt-1 whitespace-pre-wrap text-sm text-[#8ba7c7]">{note.final_text}</p>
                  )}
                </li>
              )
            })}
          </ul>
        )}
      </div>
    </section>
  )
}
