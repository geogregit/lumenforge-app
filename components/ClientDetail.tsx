'use client'

import { createClient } from '@/lib/supabase'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { formatClientAddress } from '@/lib/address'
import { inputClass } from '@/components/ui'

type Visit = { id: string; visit_date: string; visit_time: string | null }
type Doc = { id: string; file_name: string; created_at: string }
type Contact = { id: string; channel: string; created_at: string }

export default function ClientDetail({ id }: { id: string }) {
  const [locked, setLocked] = useState(true)
  const [loading, setLoading] = useState(true)
  const [client, setClient] = useState<any>(null)
  const [visits, setVisits] = useState<Visit[]>([])
  const [documents, setDocuments] = useState<Doc[]>([])
  const [contacts, setContacts] = useState<Contact[]>([])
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

  function send(channel: 'email' | 'sms') {
    if (channel === 'email' && client.email) {
      window.location.href = `mailto:${client.email}?subject=${encodeURIComponent('Message from Allay Abode')}`
    }
    if (channel === 'sms' && client.phone) {
      window.location.href = `sms:${client.phone}`
    }
    fetch(`/api/clients/${id}/contact`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ channel }),
    }).then(() => load())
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
                <button type="button" className="rounded-lg border px-3 py-2 text-sm" disabled={!client.email} onClick={() => send('email')}>Send email</button>
                <button type="button" className="rounded-lg border px-3 py-2 text-sm" disabled={!client.phone} onClick={() => send('sms')}>Send text</button>
              </div>
              <p className="mt-2 text-xs text-stone-500">Email and text open your own mail or messages app. In-app sending needs Resend and Twilio, which are not connected yet.</p>
            </>
          )}
        </div>

        <section className="mb-6 rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
          <h2 className="font-serif text-xl font-semibold text-ink">Document center</h2>
          <form onSubmit={upload} className="mt-3 flex flex-wrap items-center gap-2">
            <input name="file" type="file" className="text-sm" />
            <button className="rounded-lg bg-brand px-3 py-2 text-sm text-brand-foreground" type="submit">Upload</button>
          </form>
          <ul className="mt-4 space-y-2">
            {documents.length === 0 && <li className="text-sm text-stone-500">No files yet.</li>}
            {documents.map((doc) => (
              <li key={doc.id} className="flex items-center justify-between text-sm">
                <a className="text-brand" href={`/api/clients/${id}/documents/${doc.id}`}>{doc.file_name}</a>
                <button type="button" className="text-red-600" onClick={() => removeDoc(doc.id)}>Delete</button>
              </li>
            ))}
          </ul>
        </section>

        <VisitList title="Future Visits" visits={upcoming} empty="No upcoming visits yet." />
        <VisitList title="Past Visits" visits={past} empty="No past visits yet." />

        {contacts.length > 0 && (
          <section className="mt-6 rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
            <h2 className="font-serif text-xl font-semibold text-ink">Recent messages</h2>
            <ul className="mt-3 space-y-1 text-sm text-stone-600">
              {contacts.map((item) => (
                <li key={item.id}>{item.channel === 'sms' ? 'Text' : 'Email'} · {new Date(item.created_at).toLocaleString()}</li>
              ))}
            </ul>
          </section>
        )}
        {status && <p className="mt-4 text-sm">{status}</p>}
      </div>
    </div>
  )
}

function VisitList({ title, visits, empty }: { title: string; visits: Visit[]; empty: string }) {
  return (
    <section className="mb-6 rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
      <h2 className="mb-4 font-serif text-xl font-semibold text-ink">{title}</h2>
      {visits.length === 0 ? <p className="text-sm text-stone-500">{empty}</p> : (
        <ul className="space-y-2 text-sm text-stone-700">
          {visits.map((visit) => (
            <li key={visit.id}>{visit.visit_date}{visit.visit_time ? ` at ${visit.visit_time}` : ''}</li>
          ))}
        </ul>
      )}
    </section>
  )
}
