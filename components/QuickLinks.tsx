'use client'

import Link from 'next/link'
import { useEffect, useMemo, useState } from 'react'
import AddAppDialog from '@/components/AddAppDialog'
import AppIcon from '@/components/AppIcon'
import { useWorkspace, type WorkspaceApp, type WorkspaceCategory } from '@/components/WorkspaceProvider'
import { Button, Chip, EmptyState, Modal, Page, PageHeader, buttonClass } from '@/components/ui'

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
  const className = 'group flex h-full gap-4 rounded-2xl border border-[rgba(56,189,248,0.28)] bg-[rgba(8,18,34,0.82)] p-4 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-brand/30 hover:shadow-md'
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
        <span className="mt-1 block text-sm leading-5 text-[#8ba7c7]">{app.description}</span>
      </span>
      <button
        type="button"
        aria-label={pinned ? `Unpin ${app.name}` : `Pin ${app.name}`}
        onClick={(event) => {
          event.preventDefault()
          event.stopPropagation()
          onPin()
        }}
        className={`text-lg ${pinned ? 'text-brand' : 'text-[#8ba7c7] hover:text-brand'}`}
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
  const { workspace, apps, categories, pins, refresh, isPlatformOwner } = useWorkspace()
  const [search, setSearch] = useState('')
  const [categoryId, setCategoryId] = useState('all')
  const [notice, setNotice] = useState('')
  const [pending, setPending] = useState<WorkspaceApp | null>(null)
  const [running, setRunning] = useState(false)
  const [adding, setAdding] = useState(false)
  const [quickLink, setQuickLink] = useState<{ label: string; url: string } | null>(null)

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
  const query = search.trim().toLowerCase()
  const canAdd = Boolean(workspace && (workspace.role === 'admin' || isPlatformOwner))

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
        <h1 className="font-sans text-3xl text-ink">No business yet</h1>
        <p className="mt-3 text-[#8ba7c7]">Ask an administrator for an invite. If you run the platform, open Platform tools from Settings.</p>
      </div>
    )
  }

  return (
    <Page>
      <div data-tour="dashboard">
      <PageHeader
        eyebrow={workspace.name}
        title="Dashboard"
        description={workspace.tagline}
        actions={canAdd ? (
          <>
            <Button type="button" onClick={() => setAdding(true)}>Add app</Button>
            <Link href="/apps/edit" className={buttonClass('secondary')}>Edit apps</Link>
          </>
        ) : undefined}
      />

      <div className="mt-6 flex flex-col gap-3">
        <label className="block max-w-xl">
          <span className="sr-only">Search apps</span>
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search by name or description"
            className="w-full rounded-xl border border-[rgba(56,189,248,0.28)] bg-[rgba(8,18,34,0.82)] px-4 py-3 text-ink shadow-sm outline-none placeholder:text-[#8ba7c7] focus:border-brand focus:ring-2 focus:ring-brand/20"
          />
        </label>
        <div className="flex gap-2 overflow-x-auto pb-1" role="group" aria-label="Filter by category">
          <Chip active={categoryId === 'all'} onClick={() => setCategoryId('all')}>All</Chip>
          <Chip active={categoryId === 'favorites'} onClick={() => setCategoryId('favorites')}>Favorites</Chip>
          {categories.map((category) => (
            <Chip key={category.id} active={categoryId === category.id} onClick={() => setCategoryId(category.id)}>
              {category.name}
            </Chip>
          ))}
        </div>
        <p className="text-sm text-[#8ba7c7]">{visible.length} of {apps.length} apps</p>
        {notice && <p className="sticky top-4 z-20 rounded-xl border border-brand/20 bg-[rgba(8,18,34,0.82)] px-4 py-3 text-sm text-ink shadow-md">{notice}</p>}
      </div>

      {quickLink && !apps.some((app) => app.href === quickLink.url) && (
        <a href={quickLink.url} target="_blank" rel="noopener noreferrer" className="mt-6 flex items-center justify-between rounded-2xl border border-[rgba(56,189,248,0.28)] bg-[rgba(8,18,34,0.82)] p-4 shadow-sm">
          <span>
            <span className="block font-semibold text-ink">{quickLink.label}</span>
            <span className="mt-1 block text-sm text-[#8ba7c7]">Your file system, kept outside this app.</span>
          </span>
          <span className="text-sm font-medium text-brand">Open</span>
        </a>
      )}

      {apps.length === 0 ? (
        <div className="mt-10">
          <EmptyState action={canAdd ? <Button type="button" onClick={() => setAdding(true)}>Add app</Button> : undefined}>
            {canAdd ? 'No apps yet. Add a website or tool you already use.' : 'No apps yet. An admin can add the tools your team uses.'}
          </EmptyState>
        </div>
      ) : visible.length === 0 ? (
        <p className="mt-10 rounded-2xl border border-dashed border-[rgba(56,189,248,0.28)] bg-[rgba(8,18,34,0.82)] px-6 py-10 text-center text-[#8ba7c7]">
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

      {canAdd && (
        <div className="mt-8 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
          <button
            type="button"
            onClick={() => setAdding(true)}
            className="flex h-full min-h-24 gap-4 rounded-2xl border border-dashed border-[rgba(56,189,248,0.28)] bg-[rgba(8,18,34,0.82)] p-4 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-brand/30 hover:shadow-md"
          >
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-brand/10 text-2xl text-brand" aria-hidden="true">+</span>
            <span>
              <span className="font-semibold text-ink">Add app</span>
              <span className="mt-1 block text-sm leading-5 text-[#8ba7c7]">Choose a suggested app or add your own.</span>
            </span>
          </button>
        </div>
      )}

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
      </div>
    </Page>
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
  const tour = title.toLowerCase() === 'email' ? 'email'
    : title.toLowerCase() === 'calendar' ? 'calendar'
    : title.toLowerCase() === 'chat' ? 'chat'
    : title.toLowerCase() === 'in this workspace' ? 'clients'
    : undefined
  return (
    <section aria-labelledby={`category-${id}`} data-tour={tour}>
      <h2 id={`category-${id}`} className="text-lg font-semibold text-ink">{title}</h2>
      {description && <p className="mt-1 text-sm text-[#8ba7c7]">{description}</p>}
      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {apps.map((app) => (
          <AppTile key={app.id} app={app} pinned={pins.includes(app.id)} onPin={() => onPin(app)} onRun={() => onRun(app)} />
        ))}
      </div>
    </section>
  )
}

export type { WorkspaceCategory }
