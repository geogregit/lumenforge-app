'use client'

import Link from 'next/link'
import { useEffect, useMemo, useRef, useState } from 'react'
import AllayGreeting from '@/components/AllayGreeting'
import { burstStoreConfetti } from '@/components/store-confetti'
import {
  GUEST_DEMO_BUSINESS,
  OWNER_ONLY_NOTE,
  PREVIEW_ONLY_NOTE,
  addDemoClient,
  bookDemoVisit,
  completeDemoVisit,
  loadGuestDemoState,
  markDemoInvoicePaid,
  noteDemoRecent,
  rescheduleDemoVisit,
  saveGuestDemoState,
  toggleDemoFavorite,
  toggleDemoTask,
  type GuestDemoState,
} from '@/lib/guest-demo'
import '@/app/dashboard/demo/demo.css'

type ToolId =
  | 'clients'
  | 'schedule'
  | 'calendar'
  | 'messages'
  | 'routes'
  | 'invoices'
  | 'reports'
  | 'team'
  | 'settings'
  | 'admin'

type Tab = 'home' | 'work' | 'people' | 'money' | 'admin'
type AdminTab = 'people' | 'roles' | 'access' | 'integrations'

const TOOLS: { id: ToolId; label: string; desc: string; icon: string; color: string; tab: Exclude<Tab, 'home'> }[] = [
  { id: 'schedule', label: 'Schedule', desc: 'Today’s visits. Book, reschedule, or finish one.', icon: '🗓️', color: '#ede9fe', tab: 'work' },
  { id: 'calendar', label: 'Calendar', desc: 'Every sample visit and team event.', icon: '📆', color: '#ffedd5', tab: 'work' },
  { id: 'routes', label: 'Routes', desc: 'The order of today’s visits by area.', icon: '🗺️', color: '#d1fae5', tab: 'work' },
  { id: 'clients', label: 'Clients', desc: 'Sample clients. Add one in a single step.', icon: '🧑‍🤝‍🧑', color: '#fce7f3', tab: 'people' },
  { id: 'messages', label: 'Messages', desc: 'Sample inbox from clients and the team.', icon: '💬', color: '#e0f2fe', tab: 'people' },
  { id: 'team', label: 'Team', desc: 'Who does what at this sample business.', icon: '👥', color: '#fef9c3', tab: 'people' },
  { id: 'invoices', label: 'Invoices', desc: 'Sample invoices. Mark one paid.', icon: '🧾', color: '#dcfce7', tab: 'money' },
  { id: 'reports', label: 'Reports', desc: 'Visits, clients, and payments at a glance.', icon: '📊', color: '#fae8ff', tab: 'money' },
  { id: 'settings', label: 'Settings', desc: 'Demo options and Allay.', icon: '⚙️', color: '#f1f5f9', tab: 'admin' },
  { id: 'admin', label: 'Admin', desc: 'People, roles, access, and integrations.', icon: '🛡️', color: '#ffe4e6', tab: 'admin' },
]

const TABS: { id: Tab; label: string }[] = [
  { id: 'home', label: 'Home' },
  { id: 'work', label: 'Schedule & Visits' },
  { id: 'people', label: 'Clients & Team' },
  { id: 'money', label: 'Money & Reports' },
  { id: 'admin', label: 'Admin' },
]

const ADMIN_TABS: { id: AdminTab; label: string }[] = [
  { id: 'people', label: 'People' },
  { id: 'roles', label: 'Roles' },
  { id: 'access', label: 'Access' },
  { id: 'integrations', label: 'Integrations' },
]

const ROLES = [
  { role: 'Admin', people: 'Demo Team Member A', can: 'Everything, including Admin' },
  { role: 'Scheduler', people: 'Demo Team Member B', can: 'Schedule, Calendar, Messages' },
  { role: 'Field lead', people: 'Demo Team Member C', can: 'Schedule, Routes, Clients' },
  { role: 'Visit coordinator', people: 'Demo Team Member D', can: 'Clients, Messages' },
]

const ACCESS = [
  { tool: 'Clients', admin: true, scheduler: false, field: true },
  { tool: 'Schedule', admin: true, scheduler: true, field: true },
  { tool: 'Invoices', admin: true, scheduler: false, field: false },
  { tool: 'Admin', admin: true, scheduler: false, field: false },
]

const INTEGRATIONS = [
  { name: 'Outlook mailbox', note: 'Send email from your own mailbox.' },
  { name: 'Microsoft calendar', note: 'Keep visits on the calendar your team uses.' },
  { name: 'Text confirmations', note: 'Appointment confirmation texts.' },
  { name: 'Spreadsheet import', note: 'Bring in a client list from a file.' },
]

const GREETING_KEY = 'allay_demo_greeting_seen'
const ALLAY_OFF_KEY = 'allay_disabled_v1'

const DAYS = ['Today', 'Tomorrow', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday']
const TIMES = ['8:00 AM', '9:00 AM', '10:00 AM', '11:30 AM', '1:00 PM', '2:00 PM', '3:00 PM', '4:30 PM']
const SERVICES = ['Wellness check', 'Follow-up visit', 'New client visit', 'Home visit']

function toolById(id: string) {
  return TOOLS.find((tool) => tool.id === id)
}

export default function GuestDemo() {
  const [state, setState] = useState<GuestDemoState | null>(null)
  const [tab, setTab] = useState<Tab>('home')
  const [tool, setTool] = useState<ToolId | null>(null)
  const [adminTab, setAdminTab] = useState<AdminTab>('people')
  const [query, setQuery] = useState('')
  const [searchOpen, setSearchOpen] = useState(false)
  const [preview, setPreview] = useState('')
  const [toast, setToast] = useState('')
  const [greeting, setGreeting] = useState(false)
  const [setupOffer, setSetupOffer] = useState(false)
  const [allayOff, setAllayOff] = useState(false)
  const [clientName, setClientName] = useState('')
  const [clientArea, setClientArea] = useState('')
  const [showAddClient, setShowAddClient] = useState(false)
  const [showBook, setShowBook] = useState(false)
  const [bookClient, setBookClient] = useState('')
  const [bookDay, setBookDay] = useState('Tomorrow')
  const [bookTime, setBookTime] = useState('10:00 AM')
  const [bookService, setBookService] = useState(SERVICES[0])
  const toastTimer = useRef<number | null>(null)

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      setState(loadGuestDemoState())
      let off = false
      try {
        off = window.localStorage.getItem(ALLAY_OFF_KEY) === '1'
        setAllayOff(off)
        if (!off && window.sessionStorage.getItem(GREETING_KEY) !== '1') setGreeting(true)
      } catch {
        setGreeting(true)
      }
    })
    return () => window.cancelAnimationFrame(frame)
  }, [])

  function update(next: GuestDemoState) {
    setState(next)
    saveGuestDemoState(next)
  }

  function celebrate(message: string, event?: { clientX: number; clientY: number }) {
    const x = event && event.clientX ? event.clientX : window.innerWidth / 2
    const y = event && event.clientY ? event.clientY : window.innerHeight / 2
    burstStoreConfetti(x, y)
    setToast(message)
    if (toastTimer.current) window.clearTimeout(toastTimer.current)
    toastTimer.current = window.setTimeout(() => setToast(''), 2200)
  }

  function openTool(id: ToolId, opts?: { add?: boolean; book?: boolean }) {
    if (!state) return
    setTool(id)
    setTab(toolById(id)?.tab ?? 'home')
    setPreview('')
    setShowAddClient(Boolean(opts?.add))
    setShowBook(Boolean(opts?.book))
    setSetupOffer(false)
    update(noteDemoRecent(state, id))
    window.scrollTo({ top: 0 })
  }

  function goTab(next: Tab) {
    setTab(next)
    setTool(null)
    setPreview('')
    setShowAddClient(false)
    setShowBook(false)
  }

  function endGreeting() {
    try { window.sessionStorage.setItem(GREETING_KEY, '1') } catch {}
    setGreeting(false)
    if (!allayOff) setSetupOffer(true)
  }

  function setAllayDisabled(off: boolean) {
    setAllayOff(off)
    try { window.localStorage.setItem(ALLAY_OFF_KEY, off ? '1' : '0') } catch {}
    if (off) setSetupOffer(false)
  }

  const results = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q || !state) return []
    const tools = TOOLS.filter((item) => `${item.label} ${item.desc}`.toLowerCase().includes(q)).map((item) => ({ kind: 'Tool', label: item.label, tool: item.id }))
    const clients = state.clients.filter((client) => `${client.name} ${client.area}`.toLowerCase().includes(q)).map((client) => ({ kind: 'Client', label: `${client.name} · ${client.area}`, tool: 'clients' as ToolId }))
    const visits = state.visits.filter((visit) => `${visit.client} ${visit.when} ${visit.service}`.toLowerCase().includes(q)).map((visit) => ({ kind: 'Visit', label: `${visit.client} · ${visit.when}`, tool: 'schedule' as ToolId }))
    return [...tools, ...clients, ...visits].slice(0, 8)
  }, [query, state])

  if (!state) return <p className="p-8">Loading guest demo…</p>

  const openTasks = state.tasks.filter((task) => !task.done).length
  const unread = state.inbox.filter((item) => !item.read).length
  const dueInvoices = state.invoices.filter((invoice) => invoice.status === 'due').length

  function countFor(id: ToolId) {
    if (!state) return ''
    switch (id) {
      case 'clients': return `${state.clients.length} clients`
      case 'schedule': return `${state.visits.filter((visit) => visit.status !== 'done').length} upcoming`
      case 'calendar': return `${state.calendar.length} events`
      case 'messages': return unread ? `${unread} new` : 'All read'
      case 'routes': return `${state.visits.length} stops`
      case 'invoices': return dueInvoices ? `${dueInvoices} due` : 'All paid'
      case 'team': return `${state.team.length} people`
      case 'reports': return 'This week'
      case 'admin': return '4 sections'
      default: return allayOff ? 'Allay off' : 'Allay on'
    }
  }

  const tileTools = tab === 'home' ? TOOLS : TOOLS.filter((item) => item.tab === tab)
  const recentTools = state.recent.map(toolById).filter(Boolean) as typeof TOOLS
  const favoriteTools = state.favorites.map(toolById).filter(Boolean) as typeof TOOLS

  function Tile({ item, index }: { item: (typeof TOOLS)[number]; index: number }) {
    const fav = state!.favorites.includes(item.id)
    return (
      <div className="bd-tile" style={{ animationDelay: `${index * 35}ms` }} data-tour={item.id === 'schedule' ? 'scheduling' : item.id}>
        <button
          type="button"
          onClick={() => openTool(item.id)}
          style={{ all: 'unset', cursor: 'pointer', display: 'flex', flexDirection: 'column', gap: 10, width: '100%', flex: 1 }}
          aria-label={`Open ${item.label}`}
          data-testid={`demo-tile-${item.id}`}
        >
          <span className="bd-tile-icon" style={{ background: item.color }} aria-hidden="true">{item.icon}</span>
          <span className="bd-tile-name">{item.label}</span>
          <span className="bd-tile-desc">{item.desc}</span>
          <span className="bd-tile-count">{countFor(item.id)}</span>
        </button>
        <button
          type="button"
          className="bd-star"
          aria-pressed={fav}
          aria-label={fav ? `Remove ${item.label} from favorites` : `Add ${item.label} to favorites`}
          onClick={() => update(toggleDemoFavorite(state!, item.id))}
        >
          {fav ? '★' : '☆'}
        </button>
      </div>
    )
  }

  function Chip({ item }: { item: (typeof TOOLS)[number] }) {
    return (
      <button type="button" className="bd-chip" onClick={() => openTool(item.id)}>
        <span className="bd-chip-icon" style={{ background: item.color }} aria-hidden="true">{item.icon}</span>
        {item.label}
      </button>
    )
  }

  const current = tool ? toolById(tool) : null

  return (
    <div className="biz-demo" data-testid="guest-demo">
      <header className="bd-top">
        <span className="bd-logo">
          <span className="bd-logo-mark" aria-hidden="true">A</span>
          <span>Allay Business</span>
        </span>
        <span className="bd-badge" data-testid="guest-demo-badge">● Guest demo · sample data</span>
        <div className="bd-search">
          <span className="bd-search-icon" aria-hidden="true">⌕</span>
          <input
            type="search"
            value={query}
            placeholder="Search tools, clients, visits"
            aria-label="Search tools, clients, visits"
            data-testid="demo-search"
            onChange={(event) => { setQuery(event.target.value); setSearchOpen(true) }}
            onFocus={() => setSearchOpen(true)}
            onBlur={() => window.setTimeout(() => setSearchOpen(false), 150)}
          />
          {searchOpen && results.length > 0 ? (
            <div className="bd-search-results" role="listbox">
              {results.map((result, index) => (
                <button
                  key={`${result.kind}-${index}`}
                  type="button"
                  role="option"
                  aria-selected="false"
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => { openTool(result.tool); setQuery(''); setSearchOpen(false) }}
                >
                  <span className="bd-pill bd-pill-sched">{result.kind}</span>
                  <span>{result.label}</span>
                </button>
              ))}
            </div>
          ) : null}
        </div>
        <Link href="/login" className="bd-signin">Sign in to your real dashboard</Link>
      </header>

      <nav className="bd-tabs" role="tablist" aria-label="Dashboard topics">
        {TABS.map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            className="bd-tab"
            aria-selected={tab === item.id}
            data-testid={`demo-tab-${item.id}`}
            onClick={() => goTab(item.id)}
          >
            {item.label}
          </button>
        ))}
      </nav>

      <main className="bd-main" data-testid={tool ? `guest-demo-${tool}` : `guest-demo-${tab === 'home' ? 'dashboard' : tab}`}>
        {!tool ? (
          <>
            <div className="bd-hero">
              <div>
                <h1>{tab === 'home' ? `Welcome to ${GUEST_DEMO_BUSINESS}` : TABS.find((item) => item.id === tab)?.label}</h1>
                <p>One sign-in opens every tool. Tap a tile to jump in. Changes stay in this browser.</p>
              </div>
              <div className="bd-actions">
                <button type="button" className="bd-btn bd-btn-primary" data-testid="demo-add-client" onClick={() => openTool('clients', { add: true })}>+ Add client</button>
                <button type="button" className="bd-btn" data-testid="demo-book" onClick={() => openTool('schedule', { book: true })}>+ Book appointment</button>
              </div>
            </div>

            <div className="bd-layout">
              <div>
                {tab === 'home' && (recentTools.length > 0 || favoriteTools.length > 0) ? (
                  <>
                    {recentTools.length > 0 ? (
                      <section aria-label="Recently used">
                        <p className="bd-section-title">Recently used</p>
                        <div className="bd-row" data-testid="demo-recent">{recentTools.map((item) => <Chip key={item.id} item={item} />)}</div>
                      </section>
                    ) : null}
                    {favoriteTools.length > 0 ? (
                      <section aria-label="Favorites">
                        <p className="bd-section-title">Favorites</p>
                        <div className="bd-row" data-testid="demo-favorites">{favoriteTools.map((item) => <Chip key={item.id} item={item} />)}</div>
                      </section>
                    ) : null}
                  </>
                ) : null}
                <p className="bd-section-title">{tab === 'home' ? 'Your tools' : 'In this topic'}</p>
                <div className="bd-grid" data-tour="dashboard">
                  {tileTools.map((item, index) => <Tile key={item.id} item={item} index={index} />)}
                </div>
              </div>

              {tab === 'home' ? (
                <aside className="bd-panel" aria-label="Tasks and notifications" data-testid="demo-tasks">
                  <h2>Tasks {openTasks ? <span className="bd-pill bd-pill-due">{openTasks} open</span> : <span className="bd-pill bd-pill-done">All done 🎉</span>}</h2>
                  <ul className="bd-list">
                    {state.tasks.map((task) => (
                      <li key={task.id} className={`bd-item bd-task ${task.done ? 'is-done' : ''}`}>
                        <button
                          type="button"
                          className="bd-check"
                          aria-label={task.done ? `Mark "${task.title}" not done` : `Mark "${task.title}" done`}
                          onClick={(event) => {
                            update(toggleDemoTask(state, task.id))
                            if (!task.done) celebrate('Task done! Nice work.', event)
                          }}
                        >
                          {task.done ? '✓' : ''}
                        </button>
                        <span className="bd-task-title">{task.title}</span>
                      </li>
                    ))}
                  </ul>
                  <h2 style={{ marginTop: 18 }}>Notifications</h2>
                  <ul className="bd-list">
                    {state.inbox.slice(0, 3).map((item) => (
                      <li key={item.id} className="bd-item">
                        <p className="bd-item-title">{item.subject}</p>
                        <p className="bd-item-sub">{item.from}</p>
                      </li>
                    ))}
                  </ul>
                  <h2 style={{ marginTop: 18 }}>Today’s visits</h2>
                  <ul className="bd-list">
                    {state.visits.filter((visit) => visit.when.startsWith('Today')).map((visit) => (
                      <li key={visit.id} className="bd-item">
                        <p className="bd-item-title">{visit.client}</p>
                        <p className="bd-item-sub">{visit.when} · {visit.service}</p>
                      </li>
                    ))}
                  </ul>
                </aside>
              ) : null}
            </div>
          </>
        ) : (
          <section>
            <div className="bd-hero">
              <div>
                <button type="button" className="bd-btn bd-btn-small" onClick={() => goTab(tab)} data-testid="demo-back">← Back to {TABS.find((item) => item.id === tab)?.label}</button>
                <h1 style={{ marginTop: 10 }}>{current?.icon} {current?.label}</h1>
                <p>{current?.desc}</p>
              </div>
              <div className="bd-actions">
                {tool === 'clients' ? <button type="button" className="bd-btn bd-btn-primary" data-testid="demo-add-client" onClick={() => setShowAddClient((value) => !value)}>+ Add client</button> : null}
                {tool === 'schedule' || tool === 'calendar' ? <button type="button" className="bd-btn bd-btn-primary" data-testid="demo-book" onClick={() => setShowBook((value) => !value)}>+ Book appointment</button> : null}
              </div>
            </div>

            {showAddClient && tool === 'clients' ? (
              <form
                className="bd-panel bd-form"
                data-testid="demo-add-client-form"
                style={{ marginBottom: 16 }}
                onSubmit={(event) => {
                  event.preventDefault()
                  if (!clientName.trim()) return
                  update(addDemoClient(state, clientName, clientArea))
                  celebrate(`${clientName.trim()} added!`, { clientX: window.innerWidth / 2, clientY: window.innerHeight / 3 })
                  setClientName('')
                  setClientArea('')
                  setShowAddClient(false)
                }}
              >
                <label>Client name
                  <input value={clientName} onChange={(event) => setClientName(event.target.value)} placeholder="Sample Client D" autoFocus data-testid="demo-client-name" />
                </label>
                <label>Area
                  <input value={clientArea} onChange={(event) => setClientArea(event.target.value)} placeholder="East side" data-testid="demo-client-area" />
                </label>
                <div className="bd-actions">
                  <button type="submit" className="bd-btn bd-btn-primary" data-testid="demo-save-client">Save client</button>
                  <button type="button" className="bd-btn" onClick={() => setShowAddClient(false)}>Cancel</button>
                </div>
                <p className="bd-muted" style={{ margin: 0, fontSize: '0.85rem' }}>Saved in this browser only. Nothing is sent.</p>
              </form>
            ) : null}

            {showBook && (tool === 'schedule' || tool === 'calendar') ? (
              <form
                className="bd-panel bd-form"
                data-testid="demo-book-form"
                style={{ marginBottom: 16 }}
                onSubmit={(event) => {
                  event.preventDefault()
                  if (!bookClient) return
                  update(bookDemoVisit(state, bookClient, `${bookDay}, ${bookTime}`, bookService))
                  celebrate(`Booked ${bookClient}!`, { clientX: window.innerWidth / 2, clientY: window.innerHeight / 3 })
                  setShowBook(false)
                }}
              >
                <label>Client
                  <select value={bookClient} onChange={(event) => setBookClient(event.target.value)} data-testid="demo-book-client">
                    <option value="">Choose a client</option>
                    {state.clients.map((client) => <option key={client.id} value={client.name}>{client.name}</option>)}
                  </select>
                </label>
                <label>Day
                  <select value={bookDay} onChange={(event) => setBookDay(event.target.value)}>{DAYS.map((day) => <option key={day}>{day}</option>)}</select>
                </label>
                <label>Time
                  <select value={bookTime} onChange={(event) => setBookTime(event.target.value)}>{TIMES.map((time) => <option key={time}>{time}</option>)}</select>
                </label>
                <label>Service
                  <select value={bookService} onChange={(event) => setBookService(event.target.value)}>{SERVICES.map((service) => <option key={service}>{service}</option>)}</select>
                </label>
                <div className="bd-actions">
                  <button type="submit" className="bd-btn bd-btn-primary" data-testid="demo-save-booking">Book it</button>
                  <button type="button" className="bd-btn" onClick={() => setShowBook(false)}>Cancel</button>
                </div>
                <p className="bd-muted" style={{ margin: 0, fontSize: '0.85rem' }}>Sample booking in this browser only. No confirmation is sent.</p>
              </form>
            ) : null}

            {tool === 'clients' ? (
              <ul className="bd-list" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))' }}>
                {state.clients.map((client) => (
                  <li key={client.id} className="bd-item">
                    <p className="bd-item-title">{client.name}</p>
                    <p className="bd-item-sub">{client.area}</p>
                  </li>
                ))}
              </ul>
            ) : null}

            {tool === 'schedule' ? (
              <>
                <ul className="bd-list">
                  {state.visits.map((visit) => (
                    <li key={visit.id} className="bd-item">
                      <p className="bd-item-title">{visit.client} <span className={`bd-pill ${visit.status === 'done' ? 'bd-pill-done' : 'bd-pill-sched'}`}>{visit.status}</span></p>
                      <p className="bd-item-sub">{visit.when} · {visit.service}</p>
                      <div className="bd-actions" style={{ marginTop: 10 }}>
                        <button type="button" className="bd-btn bd-btn-small" onClick={() => update(rescheduleDemoVisit(state, visit.id, 'Tomorrow, 3:00 PM'))}>Reschedule sample visit</button>
                        <button type="button" className="bd-btn bd-btn-small" onClick={() => setPreview(`Appointment confirmation for ${visit.client}: ${PREVIEW_ONLY_NOTE}. Nothing was sent.`)}>Preview confirmation</button>
                        {visit.status !== 'done' ? (
                          <button type="button" className="bd-btn bd-btn-small bd-btn-primary" onClick={(event) => { update(completeDemoVisit(state, visit.id)); celebrate(`${visit.client}’s visit is done!`, event) }}>Mark done</button>
                        ) : null}
                      </div>
                    </li>
                  ))}
                </ul>
                {preview ? <p className="bd-note" data-testid="guest-demo-preview">{preview}</p> : null}
              </>
            ) : null}

            {tool === 'calendar' ? (
              <ul className="bd-list">
                {state.calendar.map((item) => (
                  <li key={item.id} className="bd-item">
                    <p className="bd-item-title">{item.title}</p>
                    <p className="bd-item-sub">{item.when}</p>
                  </li>
                ))}
              </ul>
            ) : null}

            {tool === 'messages' ? (
              <ul className="bd-list">
                {state.inbox.map((item) => (
                  <li key={item.id} className="bd-item">
                    <p className="bd-item-title">{item.subject}</p>
                    <p className="bd-item-sub">{item.from}</p>
                  </li>
                ))}
              </ul>
            ) : null}

            {tool === 'team' ? (
              <ul className="bd-list" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))' }}>
                {state.team.map((member) => (
                  <li key={member.name} className="bd-item">
                    <p className="bd-item-title">{member.name}</p>
                    <p className="bd-item-sub">{member.role}</p>
                  </li>
                ))}
              </ul>
            ) : null}

            {tool === 'routes' ? (
              <ol className="bd-list">
                {state.visits.map((visit, index) => {
                  const area = state.clients.find((client) => client.name === visit.client)?.area || 'Area not set'
                  return (
                    <li key={visit.id} className="bd-item">
                      <p className="bd-item-title">Stop {index + 1}: {visit.client}</p>
                      <p className="bd-item-sub">{area} · {visit.when}</p>
                    </li>
                  )
                })}
              </ol>
            ) : null}

            {tool === 'invoices' ? (
              <ul className="bd-list">
                {state.invoices.map((invoice) => (
                  <li key={invoice.id} className="bd-item">
                    <p className="bd-item-title">{invoice.client} · {invoice.amount} <span className={`bd-pill ${invoice.status === 'paid' ? 'bd-pill-paid' : 'bd-pill-due'}`}>{invoice.status}</span></p>
                    {invoice.status === 'due' ? (
                      <div className="bd-actions" style={{ marginTop: 10 }}>
                        <button type="button" className="bd-btn bd-btn-small bd-btn-primary" onClick={(event) => { update(markDemoInvoicePaid(state, invoice.id)); celebrate('Invoice marked paid!', event) }}>Mark paid (sample)</button>
                      </div>
                    ) : null}
                  </li>
                ))}
              </ul>
            ) : null}

            {tool === 'reports' ? (
              <div className="bd-stats">
                <div className="bd-stat" style={{ background: 'linear-gradient(135deg,#7c3aed,#a78bfa)' }}><b>{state.visits.length}</b><span>Visits booked</span></div>
                <div className="bd-stat" style={{ background: 'linear-gradient(135deg,#ff4f8b,#fb7185)' }}><b>{state.visits.filter((visit) => visit.status === 'done').length}</b><span>Visits done</span></div>
                <div className="bd-stat" style={{ background: 'linear-gradient(135deg,#ff8a3d,#fbbf24)' }}><b>{state.clients.length}</b><span>Clients</span></div>
                <div className="bd-stat" style={{ background: 'linear-gradient(135deg,#14b8a6,#34d399)' }}><b>{state.invoices.filter((invoice) => invoice.status === 'paid').length}/{state.invoices.length}</b><span>Invoices paid</span></div>
              </div>
            ) : null}

            {tool === 'settings' ? (
              <div className="bd-panel" style={{ maxWidth: 560 }}>
                <h2>Allay</h2>
                <p className="bd-muted" style={{ marginTop: 0 }}>Disable Allay turns off the greeting, the tour, and the setup offer in this demo.</p>
                <button type="button" className="bd-btn" data-testid="disable-allay" onClick={() => setAllayDisabled(!allayOff)}>
                  {allayOff ? 'Enable Allay' : 'Disable Allay'}
                </button>
                <h2 style={{ marginTop: 22 }}>Demo data</h2>
                <p className="bd-muted" style={{ marginTop: 0 }}>Reset puts the sample clients, visits, and tasks back to the start.</p>
                <button
                  type="button"
                  className="bd-btn"
                  data-testid="demo-reset"
                  onClick={() => {
                    try { window.localStorage.removeItem('allay_guest_demo_v1') } catch {}
                    setState(loadGuestDemoState())
                    celebrate('Demo reset.', { clientX: window.innerWidth / 2, clientY: window.innerHeight / 3 })
                  }}
                >
                  Reset demo
                </button>
              </div>
            ) : null}

            {tool === 'admin' ? (
              <div data-testid="demo-admin">
                <div className="bd-admin-tabs" role="tablist" aria-label="Admin sections">
                  {ADMIN_TABS.map((item) => (
                    <button key={item.id} type="button" role="tab" className="bd-btn bd-btn-small" aria-selected={adminTab === item.id} data-testid={`demo-admin-${item.id}`} onClick={() => setAdminTab(item.id)}>
                      {item.label}
                    </button>
                  ))}
                </div>
                {adminTab === 'people' ? (
                  <ul className="bd-list">
                    {state.team.map((member) => (
                      <li key={member.name} className="bd-item" style={{ display: 'flex', justifyContent: 'space-between', gap: 10, alignItems: 'center' }}>
                        <span><span className="bd-item-title">{member.name}</span><span className="bd-item-sub" style={{ display: 'block' }}>{member.role}</span></span>
                        <span className="bd-pill bd-pill-done">Active</span>
                      </li>
                    ))}
                  </ul>
                ) : null}
                {adminTab === 'roles' ? (
                  <ul className="bd-list">
                    {ROLES.map((role) => (
                      <li key={role.role} className="bd-item">
                        <p className="bd-item-title">{role.role}</p>
                        <p className="bd-item-sub">{role.people} · {role.can}</p>
                      </li>
                    ))}
                  </ul>
                ) : null}
                {adminTab === 'access' ? (
                  <div className="bd-panel" style={{ overflowX: 'auto' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.92rem' }}>
                      <thead><tr><th style={{ textAlign: 'left', padding: 8 }}>Tool</th><th>Admin</th><th>Scheduler</th><th>Field lead</th></tr></thead>
                      <tbody>
                        {ACCESS.map((row) => (
                          <tr key={row.tool} style={{ borderTop: '1px solid rgba(124,58,237,0.16)' }}>
                            <td style={{ padding: 8, fontWeight: 700 }}>{row.tool}</td>
                            <td style={{ textAlign: 'center' }}>{row.admin ? '✓' : '—'}</td>
                            <td style={{ textAlign: 'center' }}>{row.scheduler ? '✓' : '—'}</td>
                            <td style={{ textAlign: 'center' }}>{row.field ? '✓' : '—'}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : null}
                {adminTab === 'integrations' ? (
                  <ul className="bd-list">
                    {INTEGRATIONS.map((item) => (
                      <li key={item.name} className="bd-item" style={{ display: 'flex', justifyContent: 'space-between', gap: 10, alignItems: 'center' }}>
                        <span><span className="bd-item-title">{item.name}</span><span className="bd-item-sub" style={{ display: 'block' }}>{item.note}</span></span>
                        <span className="bd-pill bd-pill-sched">{OWNER_ONLY_NOTE}</span>
                      </li>
                    ))}
                  </ul>
                ) : null}
                <p className="bd-muted" style={{ marginTop: 14, fontSize: '0.88rem' }} data-testid="guest-demo-owner-note">Admin changes are available on your own dashboard. Confirmations in this demo are {PREVIEW_ONLY_NOTE} and are never sent.</p>
              </div>
            ) : null}
          </section>
        )}
      </main>

      {greeting ? (
        <AllayGreeting
          modules={['booking', 'clients', 'routes', 'notifications']}
          onSkip={endGreeting}
          onDone={endGreeting}
        />
      ) : null}

      {setupOffer && !greeting ? (
        <div className="bd-setup" role="dialog" aria-label="Want help setting up services?" data-testid="setup-offer">
          <p>Want help setting up services?</p>
          <div className="bd-actions">
            <button type="button" className="bd-btn bd-btn-primary" onClick={() => { setSetupOffer(false); openTool('admin'); setAdminTab('integrations') }}>Yes, show me</button>
            <button type="button" className="bd-btn" onClick={() => setSetupOffer(false)}>Not now</button>
          </div>
        </div>
      ) : null}

      {toast ? <div className="bd-toast" role="status" data-testid="demo-toast">{toast}</div> : null}
    </div>
  )
}
