'use client'

import Link from 'next/link'
import { useMemo, useState, type ReactNode } from 'react'
import AppIcon from '@/components/AppIcon'
import { useWorkspace, type WorkspaceApp, type WorkspaceCategory } from '@/components/WorkspaceProvider'

function domainOf(href: string) {
  try {
    return new URL(href).hostname
  } catch {
    return ''
  }
}

function AppTile({ app, pinned, onPin, onRun }: { app: WorkspaceApp; pinned: boolean; onPin: () => void; onRun: () => void }) {
  const external = /^https?:\/\//i.test(app.href)
  const domain = domainOf(app.href)
  const className = 'group flex h-full gap-4 rounded-2xl border border-stone-200 bg-white p-4 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-brand/30 hover:shadow-md'
  const body = (
    <>
      <span className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-brand/10 text-brand">
        <TileIcon app={app} domain={domain} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-1.5">
          <span className="font-semibold text-ink">{app.name}</span>
          {app.kind === 'action' && <span className="rounded-full bg-accent/30 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-ink">Action</span>}
        </span>
        <span className="mt-1 block text-sm leading-5 text-stone-600">{app.description}</span>
      </span>
      <button
        type="button"
        aria-label={pinned ? `Unpin ${app.name}` : `Pin ${app.name}`}
        onClick={(event) => {
          event.preventDefault()
          event.stopPropagation()
          onPin()
        }}
        className={`text-lg ${pinned ? 'text-brand' : 'text-stone-300 hover:text-brand'}`}
      >
        ★
      </button>
    </>
  )

  if (app.kind === 'action') {
    return (
      <button type="button" className={className} onClick={onRun}>
        {body}
      </button>
    )
  }
  if (external) {
    return (
      <a href={app.href} target="_blank" rel="noopener noreferrer" className={className} aria-label={`${app.name}, opens in a new tab`}>
        {body}
      </a>
    )
  }
  return (
    <Link href={app.href || '/'} className={className}>
      {body}
    </Link>
  )
}

function TileIcon({ app, domain }: { app: WorkspaceApp; domain: string }) {
  const [failed, setFailed] = useState(false)
  const src = app.logo_url || (domain ? `/api/favicon?domain=${encodeURIComponent(domain)}` : '')
  if (!src || failed) return <AppIcon name={app.icon} />
  return <img src={src} alt="" className="h-8 w-8 object-contain" onError={() => setFailed(true)} />
}

export default function QuickLinks() {
  const { workspace, apps, categories, pins, refresh } = useWorkspace()
  const [search, setSearch] = useState('')
  const [categoryId, setCategoryId] = useState('all')
  const [notice, setNotice] = useState('')
  const [pending, setPending] = useState<WorkspaceApp | null>(null)
  const [running, setRunning] = useState(false)
  const query = search.trim().toLowerCase()

  const visible = useMemo(() => {
    return apps.filter((app) => {
      const category = categories.find((item) => item.id === app.category_id)
      const haystack = `${app.name} ${app.description} ${category?.name ?? ''}`.toLowerCase()
      const matchesQuery = query.length === 0 || haystack.includes(query)
      const matchesCategory = categoryId === 'all' || categoryId === 'favorites' && pins.includes(app.id) || app.category_id === categoryId
      return matchesQuery && matchesCategory
    })
  }, [apps, categories, categoryId, pins, query])

  const favoriteApps = visible.filter((app) => pins.includes(app.id))
  const groups = categories
    .map((category) => ({ category, apps: visible.filter((app) => app.category_id === category.id) }))
    .filter((group) => group.apps.length > 0)
  const ungrouped = visible.filter((app) => !categories.some((category) => category.id === app.category_id))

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

  if (!workspace) {
    return (
      <div className="mx-auto max-w-lg p-8">
        <h1 className="font-serif text-3xl text-ink">No business yet</h1>
        <p className="mt-3 text-stone-600">Ask an administrator for an invite, or open the owner panel if you run the platform.</p>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-8 sm:py-10">
      <header className="max-w-2xl">
        <p className="text-sm font-medium tracking-wide text-brand">{workspace.name}</p>
        <h1 className="mt-1 font-serif text-3xl font-semibold tracking-tight text-ink sm:text-4xl">Apps</h1>
        <p className="mt-2 text-base text-stone-600">{workspace.tagline}</p>
      </header>

      <div className="mt-6 flex flex-col gap-3">
        <label className="block max-w-xl">
          <span className="sr-only">Search apps</span>
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search by name or description"
            className="w-full rounded-xl border border-stone-300 bg-white px-4 py-3 text-ink shadow-sm outline-none placeholder:text-stone-400 focus:border-brand focus:ring-2 focus:ring-brand/20"
          />
        </label>
        <div className="flex gap-2 overflow-x-auto pb-1" role="group" aria-label="Filter by category">
          <FilterChip active={categoryId === 'all'} onClick={() => setCategoryId('all')}>All</FilterChip>
          <FilterChip active={categoryId === 'favorites'} onClick={() => setCategoryId('favorites')}>Favorites</FilterChip>
          {categories.map((category) => (
            <FilterChip key={category.id} active={categoryId === category.id} onClick={() => setCategoryId(category.id)}>
              {category.name}
            </FilterChip>
          ))}
        </div>
        <p className="text-sm text-stone-500">{visible.length} of {apps.length} apps</p>
        {notice && <p className="sticky top-4 z-20 rounded-xl border border-brand/20 bg-white px-4 py-3 text-sm text-ink shadow-md">{notice}</p>}
      </div>

      {visible.length === 0 ? (
        <p className="mt-10 rounded-2xl border border-dashed border-stone-300 bg-white px-6 py-10 text-center text-stone-600">
          No apps match that search.
        </p>
      ) : (
        <div className="mt-8 space-y-10">
          {favoriteApps.length > 0 && categoryId !== 'favorites' && (
            <AppGroup id="favorites" title="Favorites" description="Apps you pinned for quick access." apps={favoriteApps} pins={pins} onPin={togglePin} onRun={setPending} />
          )}
          {ungrouped.length > 0 && (
            <AppGroup id="other" title="Other" description="Apps that are not in a group yet." apps={ungrouped} pins={pins} onPin={togglePin} onRun={setPending} />
          )}
          {groups.map((group) => (
            <AppGroup
              key={group.category.id}
              id={group.category.id}
              title={group.category.name}
              description={group.category.description}
              apps={group.apps}
              pins={pins}
              onPin={togglePin}
              onRun={setPending}
            />
          ))}
        </div>
      )}

      {pending && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <h2 className="font-serif text-2xl text-ink">Run {pending.name}?</h2>
            <p className="mt-2 text-sm text-stone-600">{pending.description || 'This sends a request to the automation configured for this business.'}</p>
            <div className="mt-6 flex justify-end gap-3">
              <button type="button" className="rounded-lg px-4 py-2 text-sm text-stone-600" onClick={() => setPending(null)}>Cancel</button>
              <button type="button" className="rounded-lg bg-brand px-4 py-2 text-sm text-brand-foreground" onClick={runAction} disabled={running}>
                {running ? 'Running…' : 'Run action'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

function AppGroup({ id, title, description, apps, pins, onPin, onRun }: {
  id: string
  title: string
  description: string
  apps: WorkspaceApp[]
  pins: string[]
  onPin: (app: WorkspaceApp) => void
  onRun: (app: WorkspaceApp) => void
}) {
  return (
    <section aria-labelledby={`category-${id}`}>
      <h2 id={`category-${id}`} className="text-lg font-semibold text-ink">{title}</h2>
      {description && <p className="mt-1 text-sm text-stone-600">{description}</p>}
      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {apps.map((app) => (
          <AppTile key={app.id} app={app} pinned={pins.includes(app.id)} onPin={() => onPin(app)} onRun={() => onRun(app)} />
        ))}
      </div>
    </section>
  )
}

function FilterChip({ active, onClick, children }: { active: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`shrink-0 rounded-full px-3 py-1.5 text-sm font-medium transition ${
        active ? 'bg-brand text-brand-foreground' : 'border border-stone-300 bg-white text-stone-700 hover:border-brand/40'
      }`}
    >
      {children}
    </button>
  )
}

export type { WorkspaceCategory }
