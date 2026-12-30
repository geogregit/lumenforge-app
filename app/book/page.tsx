'use client'

import { createClient } from '@/lib/supabase'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useWorkspace } from '@/components/WorkspaceProvider'
import { EmptyState, buttonClass } from '@/components/ui'

type BookingOutcome = {
  name: string
  clientId?: string
  saved: boolean
  error?: string
  email?: { detail: string }
  text?: { detail: string; href?: string }
}

export default function Book() {
  const [clients, setClients] = useState<any[]>([])
  const [selectedClients, setSelectedClients] = useState<string[]>([])
  const [search, setSearch] = useState('')
  const [date, setDate] = useState('')
  const [time, setTime] = useState('')
  const [confirmation, setConfirmation] = useState('email')
  const [status, setStatus] = useState('')
  const [busyTimes, setBusyTimes] = useState<string[]>([])
  const [stops, setStops] = useState<any[]>([])
  const [officeAddress, setOfficeAddress] = useState('')
  const [showConfirm, setShowConfirm] = useState(false)
  const [saving, setSaving] = useState(false)
  const [outcomes, setOutcomes] = useState<BookingOutcome[]>([])
  const supabase = createClient()
  const { workspace } = useWorkspace()

  const timeSlots: { label: string; value: string }[] = []
  for (let hour = 8; hour <= 16; hour++) {
    for (let minute = 0; minute < 60; minute += 15) {
      if (hour === 16 && minute > 0) break
      const h12 = hour % 12 || 12
      const m = minute.toString().padStart(2, '0')
      const ampm = hour < 12 ? 'AM' : 'PM'
      const value = `${hour.toString().padStart(2, '0')}:${m}`
      timeSlots.push({ label: `${h12}:${m} ${ampm}`, value })
    }
  }

  const filteredClients = clients.filter(c =>
    c.name?.toLowerCase().includes(search.toLowerCase()) ||
    c.phone?.includes(search) ||
    c.email?.toLowerCase().includes(search.toLowerCase())
  )

  useEffect(() => {
    if (!workspace?.id) return
    loadClients()
    loadOffice()
  }, [workspace?.id])

  useEffect(() => {
    if (date) checkAvailability(date)
  }, [date])

  async function loadOffice() {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return
    const { data } = await supabase.from('profiles').select('office_address').eq('id', user.id).single()
    setOfficeAddress(data?.office_address || '')
  }

  async function loadClients() {
    const { data } = await supabase.from('Clients').select('*').eq('workspace_id', workspace?.id)
    setClients(data || [])
  }

  async function checkAvailability(selectedDate: string) {
    try {
      // Shared calendar check. The body is only the date, so it is not limited to one business.
      const res = await fetch('https://lumenforge-prod.app.n8n.cloud/webhook/bab90c6e-d5b9-49b2-8271-ca3029af1eee', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ date: selectedDate })
      })
      const data = await res.json()
      setBusyTimes(data.unavailableTimes || [])
    } catch (err) {
      console.error(err)
    }
  }

  function toggleClient(id: string) {
    setSelectedClients(prev =>
      prev.includes(id) ? prev.filter(c => c !== id) : [...prev, id]
    )
  }

  async function getMins(from: string, to: string) {
    try {
      const res = await fetch('/api/drive-time', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ origin: from, destination: to })
      })
      const data = await res.json()
      return data.minutes || 20
    } catch {
      return 20
    }
  }

  function format(mins: number) {
    const h = Math.floor(mins / 60)
    const m = Math.round(mins % 60)
    if (h === 0) return `${m} min`
    return `${h}h ${m}m`
  }

  function formatTime(timeStr: string) {
    const [h, m] = timeStr.split(':').map(Number)
    const h12 = h % 12 || 12
    const ampm = h < 12 ? 'AM' : 'PM'
    return `${h12}:${m.toString().padStart(2, '0')} ${ampm}`
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (selectedClients.length === 0 || !date || !time) {
      setStatus('Please select clients, date, and time')
      return
    }
    if (!officeAddress) {
      setStatus('Add your office address in Settings first')
      return
    }

    setStatus('Calculating best route...')
    setStops([])
    setShowConfirm(false)

    const selected = clients.filter(c => selectedClients.includes(c.ID) && c.address)
    if (selected.length === 0) {
      setStatus('Selected clients need addresses for routing')
      return
    }

    const withDist = await Promise.all(
      selected.map(async (c) => ({
        ...c,
        dist: await getMins(officeAddress, c.address)
      }))
    )
    const ordered = [...withDist].sort((a, b) => a.dist - b.dist)

    let appointmentTime = time
    const preview: any[] = []

    for (let i = 0; i < ordered.length; i++) {
      const client = ordered[i]
      const from = i === 0 ? officeAddress : ordered[i - 1].address
      const drive = await getMins(from, client.address)

      const leaveBy = i === 0
        ? subtractMinutes(appointmentTime, drive)
        : appointmentTime

      const arriveAt = addMinutes(leaveBy, drive)

      preview.push({
        name: client.name,
        address: client.address,
        driveMin: drive,
        appointmentTime: formatTime(appointmentTime),
        leaveBy: formatTime(leaveBy),
        arriveAt: formatTime(arriveAt),
        isFirst: i === 0,
        rawTime: appointmentTime,
        clientId: client.ID
      })

      appointmentTime = addMinutes(appointmentTime, 60)
    }

    setStops(preview)
    setShowConfirm(true)
    setStatus('')
  }

  async function confirmSchedule() {
    if (!workspace?.id) {
      setStatus('Choose a business first.')
      return
    }
    setSaving(true)
    setStatus('Saving appointments…')
    const next: BookingOutcome[] = []
    for (const stop of stops) {
      try {
        const response = await fetch('/api/appointments', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            workspaceId: workspace.id,
            clientId: stop.clientId,
            date,
            time: stop.rawTime,
            timeLabel: stop.appointmentTime,
            confirmation,
          }),
        })
        const data = await response.json().catch(() => ({ saved: false, error: 'Could not read the server response.' }))
        next.push({
          name: stop.name,
          clientId: stop.clientId,
          saved: Boolean(data.saved) && response.ok,
          error: data.error,
          email: data.email,
          text: data.text,
        })
      } catch {
        next.push({ name: stop.name, saved: false, error: 'Could not reach the server. This appointment was not saved.' })
      }
    }
    setOutcomes(next)
    const savedIds = new Set(next.filter((item) => item.saved && item.clientId).map((item) => item.clientId as string))
    const remaining = stops.filter((stop) => !savedIds.has(stop.clientId))
    setStops(remaining)
    setSelectedClients((current) => current.filter((clientId) => !savedIds.has(clientId)))
    setShowConfirm(remaining.length > 0)
    const allSaved = next.length > 0 && next.every((item) => item.saved)
    setStatus(allSaved ? 'Appointments saved.' : 'Some appointments were not saved. Saved visits were taken off this list so they are not booked again.')
    setSaving(false)
  }

  function addMinutes(timeStr: string, mins: number) {
    const [h, m] = timeStr.split(':').map(Number)
    const total = h * 60 + m + mins
    const nh = Math.floor(total / 60) % 24
    const nm = total % 60
    return `${nh.toString().padStart(2, '0')}:${nm.toString().padStart(2, '0')}`
  }

  function subtractMinutes(timeStr: string, mins: number) {
    const [h, m] = timeStr.split(':').map(Number)
    let total = h * 60 + m - mins
    if (total < 0) total += 24 * 60
    const nh = Math.floor(total / 60) % 24
    const nm = total % 60
    return `${nh.toString().padStart(2, '0')}:${nm.toString().padStart(2, '0')}`
  }

  return (
    <div className="py-6">
      <div className="max-w-lg mx-auto px-4">
        <h1 className="font-sans text-3xl font-semibold tracking-tight text-ink mb-8">Schedule Appointment</h1>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Clients */}
          <div>
            <label className="block text-sm font-medium text-ink mb-2">Clients</label>

            <input
              type="text"
              placeholder="Search clients..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="w-full mb-3 p-3 rounded-xl border border-[rgba(56,189,248,0.28)] bg-[rgba(8,18,34,0.82)] text-ink shadow-sm focus:border-brand focus:ring-2 focus:ring-brand/20"
            />

            <div className="max-h-72 overflow-y-auto space-y-3 pr-1 border border-[rgba(56,189,248,0.28)] rounded-2xl p-3 bg-[rgba(8,18,34,0.82)]">
              {clients.length === 0 ? (
                <EmptyState action={(
                  <>
                    <Link href="/clients/add" className={buttonClass()}>Add client</Link>
                    {workspace?.modules.includes('import') && <Link href="/clients/import" className={buttonClass('secondary')}>Import a list</Link>}
                  </>
                )}>
                  No clients yet. Add your first client or import a list.
                </EmptyState>
              ) : filteredClients.length === 0 ? (
                <p className="text-sm text-[#8ba7c7] text-center py-6">No clients found</p>
              ) : (
                filteredClients.map(client => {
                  const selected = selectedClients.includes(client.ID)
                  const missingPhone = !client.phone
                  const missingEmail = !client.email
                  return (
                    <button
                      key={client.ID}
                      type="button"
                      onClick={() => toggleClient(client.ID)}
                      className={`w-full text-left p-4 rounded-xl border-2 transition-all duration-200 ${
                        selected
                          ? 'border-brand bg-brand/10 shadow-sm'
                          : 'border-[rgba(56,189,248,0.28)] bg-[rgba(8,18,34,0.82)] shadow-sm hover:shadow-md'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="font-medium text-ink">{client.name}</p>
                          {missingPhone && (
                            <p className="text-sm text-red-600 mt-0.5">Missing phone number</p>
                          )}
                          {missingEmail && (
                            <p className="text-sm text-red-600">Missing email</p>
                          )}
                        </div>
                        <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center flex-shrink-0 ${
                          selected ? 'border-brand bg-brand' : 'border-[rgba(56,189,248,0.28)]'
                        }`}>
                          {selected && (
                            <svg className="w-3 h-3 text-brand-foreground" fill="currentColor" viewBox="0 0 20 20">
                              <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                            </svg>
                          )}
                        </div>
                      </div>
                    </button>
                  )
                })
              )}
            </div>
          </div>

          {/* Date */}
          <div>
            <label className="block text-sm font-medium text-ink mb-2">Date</label>
            <input
              type="date"
              value={date}
              onChange={e => setDate(e.target.value)}
              className="w-full p-3 rounded-xl border border-[rgba(56,189,248,0.28)] bg-[rgba(8,18,34,0.82)] text-ink shadow-sm focus:border-brand focus:ring-2 focus:ring-brand/20"
            />
          </div>

          {/* Time */}
          <div>
            <label className="block text-sm font-medium text-ink mb-2">Start time</label>
            <select
              value={time}
              onChange={e => setTime(e.target.value)}
              className="w-full p-3 rounded-xl border border-[rgba(56,189,248,0.28)] bg-[rgba(8,18,34,0.82)] text-ink shadow-sm focus:border-brand focus:ring-2 focus:ring-brand/20"
            >
              <option value="">Select time</option>
              {timeSlots.map(slot => (
                <option key={slot.value} value={slot.value} disabled={busyTimes.includes(slot.value)}>
                  {slot.label} {busyTimes.includes(slot.value) ? '(unavailable)' : ''}
                </option>
              ))}
            </select>
          </div>

          {/* Confirmation */}
          <div>
            <label className="block text-sm font-medium text-ink mb-2">Send confirmation by</label>
            <select
              value={confirmation}
              onChange={e => setConfirmation(e.target.value)}
              className="w-full p-3 rounded-xl border border-[rgba(56,189,248,0.28)] bg-[rgba(8,18,34,0.82)] text-ink shadow-sm focus:border-brand focus:ring-2 focus:ring-brand/20"
            >
              <option value="email">Email only</option>
              <option value="sms">SMS only</option>
              <option value="both">Email + SMS</option>
            </select>
          </div>

          <button
            type="submit"
            className="w-full bg-brand text-brand-foreground hover:opacity-90 font-medium py-3 px-4 rounded-xl shadow-md hover:shadow-sm transition"
          >
            Generate Recommendation
          </button>

          {status && <p className="text-sm text-center text-[#8ba7c7]">{status}</p>}
        </form>

        {/* Recommendation preview + confirm button */}
        {stops.length > 0 && (
          <div className="mt-8 p-6 bg-[rgba(8,18,34,0.82)] rounded-2xl shadow-sm border border-[rgba(56,189,248,0.28)]">
            <h2 className="mb-4 font-sans text-xl font-semibold text-ink">Recommended Route</h2>
            {stops.map((s, i) => (
              <div key={i} className="mb-4 pb-4 border-b last:border-0 last:mb-0 last:pb-0">
                <p className="font-medium text-ink">{i + 1}. {s.name}</p>
                <p className="text-sm text-ink font-medium mt-1">Appointment: {s.appointmentTime}</p>
                <p className="text-sm text-[#8ba7c7]">Drive: {format(s.driveMin)}</p>
                <p className="text-sm text-[#8ba7c7]">
                  {s.isFirst ? 'Leave office by' : 'Leave by'}: {s.leaveBy}
                </p>
                <p className="text-sm text-[#8ba7c7]">Arrive: {s.arriveAt}</p>
              </div>
            ))}

            {showConfirm && (
              <button
                onClick={confirmSchedule}
                disabled={saving}
                className="w-full mt-6 bg-brand text-brand-foreground hover:opacity-90 disabled:opacity-50 font-medium py-3 px-4 rounded-xl shadow-md hover:shadow-sm transition"
              >
                {saving ? 'Saving…' : 'Confirm & Schedule Appointments'}
              </button>
            )}
          </div>
        )}

        {outcomes.length > 0 && (
          <div className="mt-6 space-y-3">
            {outcomes.map((item, index) => (
              <div key={`${item.name}-${index}`} className="rounded-2xl border border-[rgba(56,189,248,0.28)] bg-[rgba(8,18,34,0.82)] p-4 text-sm shadow-sm">
                <p className="font-medium text-ink">{item.name}</p>
                <p className={item.saved ? 'text-brand' : 'text-red-300'}>{item.saved ? 'Appointment saved.' : (item.error || 'Not saved.')}</p>
                {item.email && <p className="text-[#8ba7c7]">Email: {item.email.detail}</p>}
                {item.text && (
                  <p className="text-[#8ba7c7]">
                    Text: {item.text.detail}{' '}
                    {item.text.href && <a className="font-medium text-brand" href={item.text.href}>Open in your messages app</a>}
                  </p>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
