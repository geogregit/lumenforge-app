'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import {
  GUEST_DEMO_BUSINESS,
  OWNER_ONLY_NOTE,
  PREVIEW_ONLY_NOTE,
  loadGuestDemoState,
  rescheduleDemoVisit,
  saveGuestDemoState,
  type GuestDemoState,
} from '@/lib/guest-demo'

const AREAS = [
  { id: 'dashboard', label: 'Dashboard' },
  { id: 'schedule', label: 'Schedule' },
  { id: 'clients', label: 'Clients' },
  { id: 'team', label: 'Team' },
  { id: 'inbox', label: 'Inbox' },
  { id: 'calendar', label: 'Calendar' },
  { id: 'owner', label: 'Owner tools' },
] as const

type Area = (typeof AREAS)[number]['id']

export default function GuestDemo() {
  const [area, setArea] = useState<Area>('dashboard')
  const [state, setState] = useState<GuestDemoState | null>(null)
  const [preview, setPreview] = useState('')

  useEffect(() => {
    setState(loadGuestDemoState())
  }, [])

  function update(next: GuestDemoState) {
    setState(next)
    saveGuestDemoState(next)
  }

  if (!state) return <p className="p-8 text-[#8ba7c7]">Loading guest demo…</p>

  return (
    <div className="flex min-h-screen flex-col bg-canvas">
      <header className="border-b border-[rgba(56,189,248,0.28)] px-4 py-4 pr-24 md:pr-36">
        <p className="inline-flex border border-[rgba(56,189,248,0.28)] px-2 py-0.5 text-xs font-medium text-brand" data-testid="guest-demo-badge">Guest demo</p>
        <div className="mt-3 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-sm font-medium tracking-wide text-brand">{GUEST_DEMO_BUSINESS}</p>
            <h1 className="mt-1 font-sans text-3xl font-semibold tracking-tight text-ink">Business Dashboard</h1>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#8ba7c7]">Sample visits, clients, team, inbox, and calendar. Changes stay in this browser.</p>
          </div>
          <Link href="/login" className="text-sm text-ink underline decoration-[rgba(56,189,248,0.28)] underline-offset-4">
            Sign in to your real dashboard
          </Link>
        </div>
      </header>

      <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 px-4 py-6 md:flex-row">
        <nav className="flex gap-2 overflow-x-auto md:w-48 md:flex-col" aria-label="Guest demo areas">
          {AREAS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setArea(item.id)}
              className={`border px-3 py-2 text-left text-sm ${area === item.id ? 'border-brand text-ink' : 'border-[rgba(56,189,248,0.28)] text-[#8ba7c7]'}`}
            >
              {item.label}
            </button>
          ))}
        </nav>

        <main className="min-w-0 flex-1" data-testid={`guest-demo-${area}`}>
          {area === 'dashboard' ? (
            <section>
              <h2 className="text-xl font-semibold text-ink">Today at {GUEST_DEMO_BUSINESS}</h2>
              <ul className="mt-4 grid gap-3 sm:grid-cols-2">
                {state.visits.map((visit) => (
                  <li key={visit.id} className="border border-[rgba(56,189,248,0.28)] bg-[rgba(8,18,34,0.82)] p-4">
                    <p className="font-medium text-ink">{visit.client}</p>
                    <p className="mt-1 text-sm text-[#8ba7c7]">{visit.when} · {visit.service}</p>
                    <p className="mt-1 text-xs text-brand">{visit.status}</p>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          {area === 'schedule' ? (
            <section>
              <h2 className="text-xl font-semibold text-ink">Sample visits</h2>
              <ul className="mt-4 space-y-3">
                {state.visits.map((visit) => (
                  <li key={visit.id} className="border border-[rgba(56,189,248,0.28)] bg-[rgba(8,18,34,0.82)] p-4">
                    <p className="font-medium text-ink">{visit.client}</p>
                    <p className="mt-1 text-sm text-[#8ba7c7]">{visit.when}</p>
                    <button
                      type="button"
                      className="mt-3 bg-brand px-3 py-2 text-sm font-medium text-brand-foreground"
                      onClick={() => update(rescheduleDemoVisit(state, visit.id, 'Tomorrow, 3:00 PM'))}
                    >
                      Reschedule sample visit
                    </button>
                    <button
                      type="button"
                      className="mt-3 ml-3 border border-[rgba(56,189,248,0.28)] px-3 py-2 text-sm text-ink"
                      onClick={() => setPreview(`Appointment confirmation for ${visit.client}: ${PREVIEW_ONLY_NOTE}. Nothing was sent.`)}
                    >
                      Preview confirmation
                    </button>
                  </li>
                ))}
              </ul>
              {preview ? <p className="mt-4 text-sm text-brand" data-testid="guest-demo-preview">{preview}</p> : null}
            </section>
          ) : null}

          {area === 'clients' ? (
            <section>
              <h2 className="text-xl font-semibold text-ink">Sample clients</h2>
              <ul className="mt-4 space-y-3">
                {state.clients.map((client) => (
                  <li key={client.id} className="border border-[rgba(56,189,248,0.28)] p-4">
                    <p className="font-medium text-ink">{client.name}</p>
                    <p className="text-sm text-[#8ba7c7]">{client.area}</p>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          {area === 'team' ? (
            <section>
              <h2 className="text-xl font-semibold text-ink">Sample team</h2>
              <ul className="mt-4 space-y-3">
                {state.team.map((member) => (
                  <li key={member.name} className="border border-[rgba(56,189,248,0.28)] p-4">
                    <p className="font-medium text-ink">{member.name}</p>
                    <p className="text-sm text-[#8ba7c7]">{member.role}</p>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          {area === 'inbox' ? (
            <section>
              <h2 className="text-xl font-semibold text-ink">Sample inbox</h2>
              <ul className="mt-4 space-y-3">
                {state.inbox.map((item) => (
                  <li key={item.id} className="border border-[rgba(56,189,248,0.28)] p-4">
                    <p className="font-medium text-ink">{item.subject}</p>
                    <p className="text-sm text-[#8ba7c7]">{item.from}</p>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          {area === 'calendar' ? (
            <section>
              <h2 className="text-xl font-semibold text-ink">Sample calendar</h2>
              <ul className="mt-4 space-y-3">
                {state.calendar.map((item) => (
                  <li key={item.id} className="border border-[rgba(56,189,248,0.28)] p-4">
                    <p className="font-medium text-ink">{item.title}</p>
                    <p className="text-sm text-[#8ba7c7]">{item.when}</p>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          {area === 'owner' ? (
            <section data-testid="guest-demo-owner-note">
              <h2 className="text-xl font-semibold text-ink">Owner tools</h2>
              <p className="mt-3 text-sm leading-relaxed text-brand">{OWNER_ONLY_NOTE}</p>
              <ul className="mt-4 space-y-2 text-sm text-[#8ba7c7]">
                <li>Real dashboard, Edit apps, customers, and appointments</li>
                <li>Team admin, billing, and Microsoft connections</li>
                <li>Broadcasts and outbound SMS, email, or calls</li>
              </ul>
              <p className="mt-4 text-sm text-[#8ba7c7]">Confirmations in this demo are {PREVIEW_ONLY_NOTE} and are never sent.</p>
            </section>
          ) : null}
        </main>
      </div>
    </div>
  )
}
