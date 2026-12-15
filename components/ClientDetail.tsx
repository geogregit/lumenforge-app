'use client'

import { createClient } from '@/lib/supabase'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { formatClientAddress } from '@/lib/address'
import { smsHref } from '@/lib/booking'
import VisitNotes, { type VisitNote } from '@/components/VisitNotes'
import { Button, EmptyState, Modal, TextArea, TextField, buttonClass, inputClass } from '@/components/ui'

type Visit = { id: string; visit_date: string; visit_time: string | null }
type Doc = { id: string; file_name: string; created_at: string }
type Contact = { id: string; channel: string; status?: string | null; created_at: string }

export default function ClientDetail({ id }: { id: string }) {
  const [locked, setLocked] = useState(true)
  const [loading, setLoading] = useState(true)
  const [client, setClient] = useState<any>(null)
  const [visits, setVisits] = useState<Visit[]>([])
  const [documents, setDocuments] = useState<Doc[]>([])
  const [contacts, setContacts] = useState<Contact[]>([])
  const [notes, setNotes] = useState<VisitNote[]>([])
  const [viewerId, setViewerId] = useState('')
  const [outlook, setOutlook] = useState(false)
  const [texting, setTexting] = useState(false)
  const [alsoText, setAlsoText] = useState(true)
  const [composer, setComposer] = useState(false)
  const [subject, setSubject] = useState('A note for you')
  const [message, setMessage] = useState('Hello,\n\n')
  const [password, setPassword] = useState('')
  const [code, setCode] = useState('')
  const [needsCode, setNeedsCode] = useState(false)
  const [status, setStatus] = useState('')
  const [editing, setEditing] = useState(false)
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [address, setAddress] = useState('')
  const supabase = createClient()
  const router = useRouter()

  async function load() {
    const response = await fetch(`/api/clients/${id}`)
    const data = await response.json()
    if (data.locked) {
      setLocked(true)
      setClient(null)
    } else if (data.client) {
      setLocked(false)
      setClient(data.client)
      setVisits(data.visits || [])
      setDocuments(data.documents || [])
      setContacts(data.contacts || [])
      setNotes(data.notes || [])
      setViewerId(data.viewerId || '')
      setName(data.client.name || '')
      setEmail(data.client.email || '')
      setPhone(data.client.phone || '')
      setAddress(data.client.address || '')
    } else {
      setStatus(data.error || 'Client not found.')
    }
    setLoading(false)
  }

  useEffect(() => { if (id) load() }, [id])

  useEffect(() => {
    if (locked) return
    fetch('/api/auth/microsoft')
      .then((response) => response.json())
      .then((data) => setOutlook(Boolean(data.connected)))
      .catch(() => setOutlook(false))
    fetch('/api/sms')
      .then((response) => response.json())
      .then((data) => setTexting(Boolean(data.configured)))
      .catch(() => setTexting(false))
  }, [locked])

  async function unlock(event: React.FormEvent) {
    event.preventDefault()
    setStatus('Checking…')
    const response = await fetch('/api/clients/unlock', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password, code }),
    })
    const data = await response.json()
    if (data.needsCode) {
      setNeedsCode(true)
      setStatus('Enter the code from your authenticator app.')
      return
    }
    if (!response.ok) {
      setStatus(data.error || 'Could not unlock this profile.')
      return
    }
    setPassword('')
    setCode('')
    setStatus('')
    await load()
  }

  async function updateClient(event: React.FormEvent) {
    event.preventDefault()
    const { error } = await supabase.from('Clients').update({ name, email, phone, address }).eq('ID', id)
    if (error) setStatus(error.message)
    else {
      setEditing(false)
      await load()
    }
  }

  async function deleteClient() {
    if (!confirm('Delete this client?')) return
    const { error } = await supabase.from('Clients').delete().eq('ID', id)
    if (error) setStatus(error.message)
    else router.push('/clients')
  }

  async function upload(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const input = event.currentTarget.elements.namedItem('file') as HTMLInputElement
    if (!input.files?.[0]) return
    const body = new FormData()
    body.set('file', input.files[0])
    const response = await fetch(`/api/clients/${id}/documents`, { method: 'POST', body })
    const data = await response.json()
    setStatus(data.error || 'File saved.')
    input.value = ''
    await load()
  }

  async function removeDoc(docId: string) {
    if (!confirm('Delete this file?')) return
    await fetch(`/api/clients/${id}/documents/${docId}`, { method: 'DELETE' })
    await load()
  }

  function recordOpened(channel: 'email' | 'sms') {
    fetch(`/api/clients/${id}/contact`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ channel }),
    }).then(() => load())
  }

  function openMailApp() {
    if (!client.email) return
    recordOpened('email')
    window.location.href = `mailto:${client.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(message)}`
  }

  function openTextApp() {
    if (!client.phone) return
    recordOpened('sms')
    window.location.href = smsHref(client.phone, message.trim() || `Hello ${client.name || ''},`)
  }

  async function sendOutlookEmail(event: React.FormEvent) {
    event.preventDefault()
    setStatus('Sending…')
    const response = await fetch(`/api/clients/${id}/email`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ subject, text: message, alsoText: Boolean(texting && alsoText && client.phone) }),
    })
    const data = await response.json().catch(() => ({}))
    if (!response.ok) {
      setStatus(data.error || 'The email was not sent.')
      await load()
      return
    }
    setComposer(false)
    const textNote = data.text?.detail ? ` ${data.text.detail}` : ''
    setStatus(`${data.from ? `Email sent from ${data.from}.` : 'Email sent.'}${textNote}`)
    await load()
  }

  if (loading) return <p className="p-8 text-stone-500">Loading…</p>

  if (locked) {
    return (
      <div className="mx-auto max-w-md px-4 py-16">
        <h1 className="font-serif text-3xl text-ink">Profile locked</h1>
        <p className="mt-2 text-sm text-stone-600">Enter your password to view this client. It stays open for 10 minutes, then locks again.</p>
        <form onSubmit={unlock} className="mt-6 space-y-3 rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Your password" className={inputClass} required />
          {needsCode && <input value={code} onChange={(e) => setCode(e.target.value)} placeholder="Authenticator code" className={inputClass} inputMode="numeric" />}
          <button className="w-full rounded-lg bg-brand p-3 text-brand-foreground" type="submit">Unlock profile</button>
          {status && <p className="text-sm text-stone-600">{status}</p>}
        </form>
        <Link href="/clients" className="mt-4 inline-block text-sm text-brand">Back to clients</Link>
      </div>
    )
  }

  if (!client) {
    return <div className="p-8"><p>Client not found.</p><Link href="/clients" className="text-brand">Back to clients</Link></div>
  }

  const now = new Date()
  const upcoming = visits.filter((visit) => new Date(`${visit.visit_date}T${visit.visit_time || '23:59'}`) >= now)
  const past = visits.filter((visit) => new Date(`${visit.visit_date}T${visit.visit_time || '00:00'}`) < now)

  return (
    <div className="py-6">
      <div className="max-w-2xl mx-auto px-4">
        <Link href="/clients" className="mb-6 inline-block text-sm text-brand">← Back to clients</Link>
        <div className="mb-6 rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
          {editing ? (
            <form onSubmit={updateClient} className="space-y-4">
              <h1 className="font-serif text-2xl font-semibold text-ink">Edit client</h1>
              <input value={name} onChange={(e) => setName(e.target.value)} className={inputClass} aria-label="Name" required />
              <input value={email} onChange={(e) => setEmail(e.target.value)} className={inputClass} aria-label="Email" />
              <input value={phone} onChange={(e) => setPhone(e.target.value)} className={inputClass} aria-label="Phone" />
              <input value={address} onChange={(e) => setAddress(e.target.value)} className={inputClass} aria-label="Address" />
              <button className="rounded-lg bg-brand px-4 py-2 text-sm text-brand-foreground" type="submit">Save</button>
              <button type="button" className="ml-2 rounded-lg border border-stone-300 bg-white px-4 py-2 text-sm text-ink" onClick={() => setEditing(false)}>Cancel</button>
            </form>
          ) : (
            <>
              <div className="flex items-start justify-between gap-3">
                <h1 className="font-serif text-3xl font-semibold tracking-tight text-ink">{client.name}</h1>
                <div className="flex gap-3 text-sm">
                  <button type="button" className="text-brand" onClick={() => setEditing(true)}>Edit</button>
                  <button type="button" className="text-red-600" onClick={deleteClient}>Delete</button>
                </div>
              </div>
              <div className="mt-4 space-y-2 text-sm text-stone-700">
                <p><span className="font-medium">Email:</span> {client.email || 'Missing'}</p>
                <p><span className="font-medium">Phone:</span> {client.phone || 'Missing'}</p>
                <p><span className="font-medium">Address:</span> {formatClientAddress(client) || '—'}</p>
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                {outlook ? (
                  <Button type="button" variant="secondary" disabled={!client.email} onClick={() => { setAlsoText(true); setComposer(true) }}>
                    {texting && client.phone ? 'Send email and text' : 'Send email'}
                  </Button>
                ) : (
                  <Button type="button" variant="secondary" disabled={!client.email} onClick={openMailApp}>Open email</Button>
                )}
                {!texting && (
                  <Button type="button" variant="secondary" disabled={!client.phone} onClick={openTextApp}>Open text on your phone</Button>
                )}
              </div>
              <p className="mt-2 text-xs text-stone-500">
                {texting
                  ? 'When texting is on, sending an email also texts this client if they have a phone number. The text comes from the texting service.'
                  : 'Automatic texting is not set up yet. Open text on your phone starts a message there. It is not sent until you send it.'}
                {outlook ? ' Email sends from your Outlook mailbox after you review it.' : ' Email opens your own mail app until Outlook is connected in Settings.'}
              </p>
            </>
          )}
        </div>

        <section className="mb-6 rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
          <h2 className="font-serif text-xl font-semibold text-ink">Document center</h2>
          <form onSubmit={upload} className="mt-3 flex flex-wrap items-center gap-2">
            <input name="file" type="file" className="text-sm" />
            <button className="rounded-lg bg-brand px-3 py-2 text-sm text-brand-foreground" type="submit">Upload</button>
          </form>
          <div className="mt-4">
            {documents.length === 0 ? (
              <EmptyState>
                No documents yet. Upload a file to keep it with this client.
              </EmptyState>
            ) : (
              <ul className="space-y-2">
            {documents.map((doc) => (
              <li key={doc.id} className="flex items-center justify-between text-sm">
                <a className="text-brand" href={`/api/clients/${id}/documents/${doc.id}`}>{doc.file_name}</a>
                <button type="button" className="text-red-600" onClick={() => removeDoc(doc.id)}>Delete</button>
              </li>
            ))}
              </ul>
            )}
          </div>
        </section>

        <VisitNotes clientId={id} notes={notes} viewerId={viewerId} onSaved={load} />

        <VisitList title="Future visits" visits={upcoming} empty="No upcoming visits yet. Schedule the next one." actionHref="/book" actionLabel="Schedule" />
        <VisitList title="Past visits" visits={past} empty="No past visits yet. A visit shows up here after the day has passed." actionHref="#visit-notes" actionLabel="Write a note" />

        <section className="mt-6 rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
          <h2 className="font-serif text-xl font-semibold text-ink">Recent messages</h2>
          {contacts.length === 0 ? (
            <div className="mt-4">
              <EmptyState action={client.email ? <Button type="button" onClick={outlook ? () => { setAlsoText(true); setComposer(true) } : openMailApp}>{outlook ? (texting && client.phone ? 'Send email and text' : 'Send email') : 'Open email'}</Button> : undefined}>
                No messages yet. Email from here{texting ? ', and a text can go with it.' : ', or open a text on your phone.'}
              </EmptyState>
            </div>
          ) : (
            <ul className="mt-3 space-y-1 text-sm text-stone-600">
              {contacts.map((item) => (
                <li key={item.id}>{contactLabel(item)} · {new Date(item.created_at).toLocaleString()}</li>
              ))}
            </ul>
          )}
        </section>
        {status && <p className="mt-4 text-sm">{status}</p>}
        <Modal open={composer} title={texting && alsoText && client.phone ? 'Review email and text' : 'Review email'} description="Email sends from your Outlook mailbox." onDismiss={() => setComposer(false)}>
          <form onSubmit={sendOutlookEmail} className="space-y-3">
            <TextField label="To" value={client.email || ''} readOnly />
            <TextField label="Subject" value={subject} onChange={(event) => setSubject(event.target.value)} required />
            <TextArea label="Message" value={message} onChange={(event) => setMessage(event.target.value)} rows={6} required />
            {texting && client.phone ? (
              <label className="flex items-start gap-2 text-sm text-stone-600">
                <input type="checkbox" className="mt-1" checked={alsoText} onChange={(event) => setAlsoText(event.target.checked)} />
                <span>Also send this message as a text. The text comes from the texting service, not your phone.</span>
              </label>
            ) : (
              <p className="text-sm text-stone-600">Automatic texting is not set up yet, so this will not send a text.</p>
            )}
            <div className="flex justify-end gap-2">
              <Button type="button" variant="secondary" onClick={() => setComposer(false)}>Cancel</Button>
              <Button type="submit">{texting && alsoText && client.phone ? 'Send email and text' : 'Send from Outlook'}</Button>
            </div>
          </form>
        </Modal>
      </div>
    </div>
  )
}

function contactLabel(item: Contact) {
  const text = item.channel === 'sms'
  if (item.status === 'sent') return text ? 'Text sent' : 'Email sent'
  if (item.status === 'failed') return text ? 'Text failed' : 'Email failed'
  return text ? 'Text opened on your phone' : 'Email opened in your mail app'
}

function VisitList({ title, visits, empty, actionHref, actionLabel }: { title: string; visits: Visit[]; empty: string; actionHref: string; actionLabel: string }) {
  return (
    <section className="mb-6 rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
      <h2 className="mb-4 font-serif text-xl font-semibold text-ink">{title}</h2>
      {visits.length === 0 ? (
        <EmptyState action={<Link href={actionHref} className={buttonClass()}>{actionLabel}</Link>}>
          {empty}
        </EmptyState>
      ) : (
        <ul className="space-y-2 text-sm text-stone-700">
          {visits.map((visit) => (
            <li key={visit.id}>{visit.visit_date}{visit.visit_time ? ` at ${visit.visit_time}` : ''}</li>
          ))}
        </ul>
      )}
    </section>
  )
}
