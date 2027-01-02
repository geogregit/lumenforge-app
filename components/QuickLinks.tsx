'use client'

import Link from 'next/link'
import { useEffect, useMemo, useState } from 'react'
import AddAppDialog from '@/components/AddAppDialog'
import AppIcon from '@/components/AppIcon'
import { burstStoreConfetti } from '@/components/store-confetti'
import { useWorkspace, type WorkspaceApp, type WorkspaceCategory } from '@/components/WorkspaceProvider'
import { Button, Modal } from '@/components/ui'
import '@/app/dashboard/demo/demo.css'

const RECENT_KEY = 'allay_dashboard_recent_v1'
const TASKS_KEY = 'allay_dashboard_tasks_v1'

type Task = { id: string; title: string; href?: string; done: boolean }

function domainOf(href: string) {
  try {
    return new URL(href).hostname
  } catch {
    return ''
  }
}

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : fallback
  } catch {
    return fallback
  }
}

function writeJson(key: string, value: unknown) {
  try { window.localStorage.setItem(key, JSON.stringify(value)) } catch {}
}

function TileIcon({ app, domain }: { app: WorkspaceApp; domain: string }) {
  const [failed, setFailed] = useState(false)
  const src = app.logo_url || (domain ? `/api/favicon?domain=${encodeURIComponent(domain)}` : '')
  if (!src || failed) return <AppIcon name={app.icon} className="h-7 w-7" />
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt="" className="h-8 w-8 object-contain" onError={() => setFailed(true)} />
}

const TILE_COLORS = ['#ede9fe', '#ffedd5', '#d1fae5', '#fce7f3', '#e0f2fe', '#fef9c3', '#dcfce7', '#fae8ff']

function colorFor(index: number) {
  return TILE_COLORS[index % TILE_COLORS.length]
}

export default function QuickLinks() {
  const { workspace, apps, categories, pins, refresh, isPlatformOwner, name } = useWorkspace()
  const [search, setSearch] = useState('')
  const [tab, setTab] = useState('home')
  const [notice, setNotice] = useState('')
  const [pending, setPending] = useState<WorkspaceApp | null>(null)
  const [running, setRunning] = useState(false)
  const [adding, setAdding] = useState(false)
  const [quickLink, setQuickLink] = useState<{ label: string; url: string } | null>(null)
  const [recent, setRecent] = useState<string[]>([])
  const [tasks, setTasks] = useState<Task[]>([])
  const [adminTab, setAdminTab] = useState<'people' | 'roles' | 'access' | 'integrations'>('people')
  const [toast, setToast] = useState('')

  const modules = useMemo(() => new Set(workspace?.modules || []), [workspace?.modules])
  const admin = workspace?.role === 'admin'
  const canAdd = Boolean(workspace && (admin || isPlatformOwner))

  useEffect(() => {
    let cancelled = false
    fetch('/api/onboarding')
      .then((response) => response.json())
      .then((data) => {
        if (cancelled || !data.ready || data.documentChoice !== 'own' || !data.quickLinkUrl) return
        setQuickLink({ label: data.quickLinkLabel || 'Your files', url: data.quickLinkUrl })
      })
      .catch(() => {})
    return () => { cancelled = true }
  }, [workspace?.id])

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      setRecent(readJson<string[]>(RECENT_KEY, []))
    })
    return () => window.cancelAnimationFrame(frame)
  }, [])

  useEffect(() => {
    if (!workspace?.id) return
    const frame = window.requestAnimationFrame(() => {
      const saved = readJson<Record<string, boolean>>(`${TASKS_KEY}:${workspace.id}`, {})
      const list: Task[] = []
      if (modules.has('clients')) list.push({ id: 'add-client', title: 'Add a client', href: '/clients/add' , done: Boolean(saved['add-client']) })
      if (modules.has('booking')) list.push({ id: 'book', title: 'Book an appointment', href: '/book', done: Boolean(saved.book) })
      if (modules.has('routes')) list.push({ id: 'routes', title: 'Plan today’s routes', href: '/routes', done: Boolean(saved.routes) })
      list.push({ id: 'settings', title: 'Check your settings', href: '/settings', done: Boolean(saved.settings) })
      setTasks(list)
    })
    return () => window.cancelAnimationFrame(frame)
  }, [workspace?.id, modules])

  function noteRecent(id: string) {
    setRecent((current) => {
      const next = [id, ...current.filter((item) => item !== id)].slice(0, 6)
      writeJson(RECENT_KEY, next)
      return next
    })
  }

  function celebrate(message: string, event?: { clientX: number; clientY: number }) {
    burstStoreConfetti(event?.clientX || window.innerWidth / 2, event?.clientY || window.innerHeight / 2)
    setToast(message)
    window.setTimeout(() => setToast(''), 2200)
  }

  function toggleTask(task: Task, event: { clientX: number; clientY: number }) {
    if (!workspace?.id) return
    const next = tasks.map((item) => item.id === task.id ? { ...item, done: !item.done } : item)
    setTasks(next)
    writeJson(`${TASKS_KEY}:${workspace.id}`, Object.fromEntries(next.map((item) => [item.id, item.done])))
    if (!task.done) celebrate('Task done! Nice work.', event)
  }

  async function togglePin(app: WorkspaceApp) {
    await fetch(`/api/apps/${app.id}`, { method: 'POST' })
    await refresh()
  }

  async function runAction() {
    if (!pending) return
    setRunning(true)
    setNotice('')
    const response = await fetch(`/api/apps/${pending.id}/run`, { method: 'POST' })
    const data = await response.json()
    setNotice(data.message || data.error || 'The action finished.')
    setRunning(false)
    setPending(null)
  }

  const query = search.trim().toLowerCase()
  const matches = useMemo(() => apps.filter((app) => {
    const category = categories.find((item) => item.id === app.category_id)
    const haystack = `${app.name} ${app.description} ${category?.name ?? ''}`.toLowerCase()
    return query.length === 0 || haystack.includes(query)
  }), [apps, categories, query])

  const categoryTabs = categories.filter((category) => apps.some((app) => app.category_id === category.id))
  const favoriteApps = matches.filter((app) => pins.includes(app.id))
  const recentApps = recent.map((id) => apps.find((app) => app.id === id)).filter(Boolean) as WorkspaceApp[]

  if (!workspace) {
    return (
      <div className="biz-demo">
        <div className="bd-main">
          <h1 className="text-3xl font-extrabold">No business yet</h1>
          <p className="bd-muted mt-3">Ask an administrator for an invite. If you run the platform, open Platform tools from Settings.</p>
        </div>
      </div>
    )
  }

  const visibleForTab = tab === 'home' || tab === 'admin'
    ? matches
    : tab === 'favorites'
      ? favoriteApps
      : tab === 'other'
        ? matches.filter((app) => !categories.some((category) => category.id === app.category_id))
        : matches.filter((app) => app.category_id === tab)

  const ungrouped = matches.filter((app) => !categories.some((category) => category.id === app.category_id))
  const openTasks = tasks.filter((task) => !task.done).length

  function Tile({ app, index }: { app: WorkspaceApp; index: number }) {
    const pinned = pins.includes(app.id)
    const external = /^https?:\/\//i.test(app.href)
    const domain = domainOf(app.href)
    const category = categories.find((item) => item.id === app.category_id)
    const tour = category?.name.toLowerCase() === 'email' ? 'email'
      : category?.name.toLowerCase() === 'calendar' ? 'calendar'
      : category?.name.toLowerCase() === 'chat' ? 'chat'
      : app.href.startsWith('/clients') ? 'clients'
      : app.href === '/book' ? 'scheduling'
      : app.href === '/routes' ? 'routes'
      : app.href === '/notifications' ? 'notifications'
      : undefined
    const inner = (
      <>
        <span className="bd-tile-icon" style={{ background: colorFor(index) }} aria-hidden="true">
          <TileIcon app={app} domain={domain} />
        </span>
        <span className="bd-tile-name">{app.name}</span>
        {app.description ? <span className="bd-tile-desc">{app.description}</span> : null}
        <span className="bd-tile-count">{app.kind === 'action' ? 'Action · tap to run' : external ? 'Opens in a new tab' : category?.name || 'In this workspace'}</span>
      </>
    )
    const innerStyle = { all: 'unset', cursor: 'pointer', display: 'flex', flexDirection: 'column', gap: 10, width: '100%', flex: 1 } as const
    return (
      <div className="bd-tile" style={{ animationDelay: `${Math.min(index, 12) * 35}ms` }} data-tour={tour} data-testid={`dash-tile-${app.id}`}>
        {app.kind === 'action' ? (
          <button type="button" style={innerStyle} onClick={() => { noteRecent(app.id); setPending(app) }} aria-label={`Run ${app.name}`}>{inner}</button>
        ) : external ? (
          <a href={app.href} target="_blank" rel="noopener noreferrer" style={innerStyle} onClick={() => noteRecent(app.id)} aria-label={`${app.name}, opens in a new tab`}>{inner}</a>
        ) : (
          <Link href={app.href || '/'} style={innerStyle} onClick={() => noteRecent(app.id)} aria-label={`Open ${app.name}`}>{inner}</Link>
        )}
        <button
          type="button"
          className="bd-star"
          aria-pressed={pinned}
          aria-label={pinned ? `Unpin ${app.name}` : `Pin ${app.name}`}
          onClick={(event) => { event.preventDefault(); event.stopPropagation(); void togglePin(app) }}
        >
          {pinned ? '★' : '☆'}
        </button>
      </div>
    )
  }

  function ChipLink({ app }: { app: WorkspaceApp }) {
    const external = /^https?:\/\//i.test(app.href)
    const body = (
      <>
        <span className="bd-chip-icon" style={{ background: '#f3e8ff' }} aria-hidden="true"><TileIcon app={app} domain={domainOf(app.href)} /></span>
        {app.name}
      </>
    )
    if (app.kind === 'action') return <button type="button" className="bd-chip" onClick={() => { noteRecent(app.id); setPending(app) }}>{body}</button>
    if (external) return <a href={app.href} target="_blank" rel="noopener noreferrer" className="bd-chip" onClick={() => noteRecent(app.id)}>{body}</a>
    return <Link href={app.href || '/'} className="bd-chip" onClick={() => noteRecent(app.id)}>{body}</Link>
  }

  const tabs: { id: string; label: string }[] = [
    { id: 'home', label: 'Home' },
    ...categoryTabs.map((category) => ({ id: category.id, label: category.name })),
    ...(ungrouped.length > 0 && categoryTabs.length > 0 ? [{ id: 'other', label: 'Other' }] : []),
    ...(admin || isPlatformOwner ? [{ id: 'admin', label: 'Admin' }] : []),
  ]

  return (
    <div className="biz-demo biz-signed" data-testid="signed-dashboard">
      <header className="bd-top">
        <span className="bd-logo">
          <span className="bd-logo-mark" aria-hidden="true">A</span>
          <span>{workspace.name}</span>
        </span>
        <div className="bd-search">
          <span className="bd-search-icon" aria-hidden="true">⌕</span>
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search apps and tools"
            aria-label="Search apps and tools"
            data-testid="dash-search"
          />
        </div>
        {canAdd ? (
          <div className="bd-actions">
            <button type="button" className="bd-btn bd-btn-primary bd-btn-small" onClick={() => setAdding(true)}>Add app</button>
            <Link href="/apps/edit" className="bd-btn bd-btn-small">Edit apps</Link>
          </div>
        ) : null}
      </header>

      <nav className="bd-tabs" role="tablist" aria-label="Dashboard topics">
        {tabs.map((item) => (
          <button key={item.id} type="button" role="tab" className="bd-tab" aria-selected={tab === item.id} data-testid={`dash-tab-${item.id}`} onClick={() => setTab(item.id)}>
            {item.label}
          </button>
        ))}
      </nav>

      <main className="bd-main">
        {tab !== 'admin' ? (
          <>
            <div className="bd-hero">
              <div data-tour="dashboard">
                <h1>{tab === 'home' ? `Welcome${name ? `, ${name.split(' ')[0]}` : ''}` : tabs.find((item) => item.id === tab)?.label}</h1>
                <p>{workspace.tagline || 'One sign-in opens every tool. Tap a tile to jump in.'}</p>
              </div>
              <div className="bd-actions">
                {modules.has('clients') ? <Link href="/clients/add" className="bd-btn bd-btn-primary" data-testid="dash-add-client">+ Add client</Link> : null}
                {modules.has('booking') ? <Link href="/book" className="bd-btn" data-testid="dash-book">+ Book appointment</Link> : null}
              </div>
            </div>

            <div className="bd-layout">
              <div>
                {tab === 'home' && recentApps.length > 0 ? (
                  <section aria-label="Recently used">
                    <p className="bd-section-title">Recently used</p>
                    <div className="bd-row" data-testid="dash-recent">{recentApps.map((app) => <ChipLink key={app.id} app={app} />)}</div>
                  </section>
                ) : null}
                {tab === 'home' && favoriteApps.length > 0 ? (
                  <section aria-label="Favorites">
                    <p className="bd-section-title">Favorites</p>
                    <div className="bd-row" data-testid="dash-favorites">{favoriteApps.map((app) => <ChipLink key={app.id} app={app} />)}</div>
                  </section>
                ) : null}

                {quickLink && !apps.some((app) => app.href === quickLink.url) ? (
                  <a href={quickLink.url} target="_blank" rel="noopener noreferrer" className="bd-panel" style={{ display: 'flex', justifyContent: 'space-between', marginTop: 14 }}>
                    <span>
                      <span className="bd-item-title" style={{ display: 'block' }}>{quickLink.label}</span>
                      <span className="bd-item-sub" style={{ display: 'block' }}>Your file system, kept outside this app.</span>
                    </span>
                    <span style={{ fontWeight: 700, color: '#7c3aed' }}>Open</span>
                  </a>
                ) : null}

                {notice ? <p className="bd-note" role="status">{notice}</p> : null}

                {apps.length === 0 ? (
                  <div className="bd-panel" style={{ marginTop: 16 }}>
                    <p className="bd-muted">{canAdd ? 'No apps yet. Add a website or tool you already use.' : 'No apps yet. An admin can add the tools your team uses.'}</p>
                    {canAdd ? <button type="button" className="bd-btn bd-btn-primary" style={{ marginTop: 10 }} onClick={() => setAdding(true)}>Add app</button> : null}
                  </div>
                ) : visibleForTab.length === 0 ? (
                  <p className="bd-panel bd-muted" style={{ marginTop: 16, textAlign: 'center' }}>No apps match that search.</p>
                ) : tab === 'home' && query.length === 0 ? (
                  <>
                    {ungrouped.length > 0 ? (
                      <section aria-labelledby="dash-other">
                        <p className="bd-section-title" id="dash-other">Other</p>
                        <div className="bd-grid">{ungrouped.map((app, index) => <Tile key={app.id} app={app} index={index} />)}</div>
                      </section>
                    ) : null}
                    {categoryTabs.map((category) => {
                      const group = matches.filter((app) => app.category_id === category.id)
                      if (group.length === 0) return null
                      return (
                        <section key={category.id} aria-labelledby={`dash-cat-${category.id}`}>
                          <p className="bd-section-title" id={`dash-cat-${category.id}`}>{category.name}</p>
                          <div className="bd-grid">{group.map((app, index) => <Tile key={app.id} app={app} index={index} />)}</div>
                        </section>
                      )
                    })}
                  </>
                ) : (
                  <>
                    <p className="bd-section-title">{visibleForTab.length} of {apps.length} apps</p>
                    <div className="bd-grid">{visibleForTab.map((app, index) => <Tile key={app.id} app={app} index={index} />)}</div>
                  </>
                )}

                {canAdd ? (
                  <button type="button" className="bd-tile" style={{ marginTop: 16, width: '100%', borderStyle: 'dashed', minHeight: 0, flexDirection: 'row', alignItems: 'center' }} onClick={() => setAdding(true)}>
                    <span className="bd-tile-icon" style={{ background: '#f3e8ff', color: '#7c3aed' }} aria-hidden="true">+</span>
                    <span>
                      <span className="bd-tile-name" style={{ display: 'block' }}>Add app</span>
                      <span className="bd-tile-desc" style={{ display: 'block' }}>Choose a suggested app or add your own.</span>
                    </span>
                  </button>
                ) : null}
              </div>

              {tab === 'home' ? (
                <aside className="bd-panel" aria-label="Tasks and notifications" data-testid="dash-tasks">
                  <h2>Tasks {openTasks ? <span className="bd-pill bd-pill-due">{openTasks} open</span> : tasks.length ? <span className="bd-pill bd-pill-done">All done 🎉</span> : null}</h2>
                  <ul className="bd-list">
                    {tasks.map((task) => (
                      <li key={task.id} className={`bd-item bd-task ${task.done ? 'is-done' : ''}`}>
                        <button type="button" className="bd-check" aria-label={task.done ? `Mark "${task.title}" not done` : `Mark "${task.title}" done`} onClick={(event) => toggleTask(task, event)}>
                          {task.done ? '✓' : ''}
                        </button>
                        {task.href ? <Link href={task.href} className="bd-task-title" style={{ color: 'inherit' }}>{task.title}</Link> : <span className="bd-task-title">{task.title}</span>}
                      </li>
                    ))}
                  </ul>
                  <h2 style={{ marginTop: 18 }}>Notifications</h2>
                  <div className="bd-item">
                    <p className="bd-item-sub" style={{ marginTop: 0 }}>Updates for this business show up on the Notifications page.</p>
                    <Link href="/notifications" className="bd-btn bd-btn-small" style={{ marginTop: 8 }}>Open notifications</Link>
                  </div>
                  <h2 style={{ marginTop: 18 }}>Shortcuts</h2>
                  <div className="bd-actions">
                    {modules.has('clients') ? <Link href="/clients" className="bd-btn bd-btn-small">Clients</Link> : null}
                    {modules.has('booking') ? <Link href="/book" className="bd-btn bd-btn-small">Schedule</Link> : null}
                    <Link href="/settings" className="bd-btn bd-btn-small">Settings</Link>
                    <Link href="/help" className="bd-btn bd-btn-small">Help</Link>
                  </div>
                </aside>
              ) : null}
            </div>
          </>
        ) : (
          <section data-testid="dash-admin">
            <div className="bd-hero">
              <div>
                <h1>🛡️ Admin</h1>
                <p>People, roles, access, and integrations for {workspace.name}.</p>
              </div>
            </div>
            <div className="bd-admin-tabs" role="tablist" aria-label="Admin sections">
              {([['people', 'People'], ['roles', 'Roles'], ['access', 'Access'], ['integrations', 'Integrations']] as const).map(([id, label]) => (
                <button key={id} type="button" role="tab" className="bd-btn bd-btn-small" aria-selected={adminTab === id} onClick={() => setAdminTab(id)}>{label}</button>
              ))}
            </div>
            {adminTab === 'people' ? (
              <div className="bd-panel">
                <p className="bd-item-title">Signed in as {name || 'you'} · {admin ? 'Admin' : 'Member'}</p>
                <p className="bd-item-sub">Invite people and manage who belongs to this business from Platform tools.</p>
                <div className="bd-actions" style={{ marginTop: 12 }}>
                  {isPlatformOwner ? <Link href="/owner" className="bd-btn bd-btn-primary bd-btn-small">Platform tools</Link> : null}
                  <Link href="/settings" className="bd-btn bd-btn-small">Settings</Link>
                </div>
              </div>
            ) : null}
            {adminTab === 'roles' ? (
              <ul className="bd-list">
                <li className="bd-item"><p className="bd-item-title">Admin</p><p className="bd-item-sub">Adds and edits apps, changes branding, and manages the business.</p></li>
                <li className="bd-item"><p className="bd-item-title">Member</p><p className="bd-item-sub">Uses the tools that are turned on for this business.</p></li>
              </ul>
            ) : null}
            {adminTab === 'access' ? (
              <div className="bd-panel">
                <p className="bd-item-title">Tools turned on</p>
                <ul className="bd-list" style={{ marginTop: 10 }}>
                  {[['booking', 'Scheduling'], ['clients', 'Clients'], ['import', 'Import clients'], ['routes', 'Routes'], ['notifications', 'Notifications']].map(([key, label]) => (
                    <li key={key} className="bd-item" style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span>{label}</span>
                      <span className={`bd-pill ${modules.has(key) ? 'bd-pill-done' : 'bd-pill-sched'}`}>{modules.has(key) ? 'On' : 'Off'}</span>
                    </li>
                  ))}
                </ul>
                {isPlatformOwner ? <Link href="/owner" className="bd-btn bd-btn-small" style={{ marginTop: 12 }}>Change tools in Platform tools</Link> : null}
              </div>
            ) : null}
            {adminTab === 'integrations' ? (
              <ul className="bd-list">
                <li className="bd-item" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                  <span><span className="bd-item-title">Outlook mailbox</span><span className="bd-item-sub" style={{ display: 'block' }}>Connect your mailbox in Settings.</span></span>
                  <Link href="/settings" className="bd-btn bd-btn-small">Open Settings</Link>
                </li>
                <li className="bd-item" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                  <span><span className="bd-item-title">Branding</span><span className="bd-item-sub" style={{ display: 'block' }}>Business name, logo, and colors.</span></span>
                  <Link href="/branding" className="bd-btn bd-btn-small">Open Branding</Link>
                </li>
                <li className="bd-item" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                  <span><span className="bd-item-title">Apps</span><span className="bd-item-sub" style={{ display: 'block' }}>Add, edit, or remove the apps on this dashboard.</span></span>
                  <Link href="/apps/edit" className="bd-btn bd-btn-small">Edit apps</Link>
                </li>
              </ul>
            ) : null}
          </section>
        )}
      </main>

      <Modal
        open={Boolean(pending)}
        title={pending ? `Run ${pending.name}?` : 'Run action?'}
        description={pending?.description || 'This sends a request to the automation configured for this business.'}
        onDismiss={() => setPending(null)}
      >
        <div className="flex justify-end gap-3">
          <Button type="button" variant="ghost" onClick={() => setPending(null)}>Cancel</Button>
          <Button type="button" onClick={runAction} disabled={running}>{running ? 'Running…' : 'Run action'}</Button>
        </div>
      </Modal>
      <AddAppDialog open={adding} onClose={() => setAdding(false)} />
      {toast ? <div className="bd-toast" role="status">{toast}</div> : null}
    </div>
  )
}

export type { WorkspaceCategory }
