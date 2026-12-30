'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { APP_ICONS } from '@/components/AppIcon'
import { useWorkspace, type WorkspaceApp, type WorkspaceCategory } from '@/components/WorkspaceProvider'
import { suggestedApps, type SuggestedApp } from '@/config/catalog'
import { Button, Chip, Modal, SelectField, TextField } from '@/components/ui'

function sameApp(existing: WorkspaceApp, app: { name: string; href: string }) {
  const name = app.name.trim().toLowerCase()
  const href = app.href.trim().toLowerCase()
  return existing.name.trim().toLowerCase() === name || (href.length > 0 && existing.href.trim().toLowerCase() === href)
}

export default function AddAppDialog({
  open,
  onClose,
  initial,
  onCreated,
}: {
  open: boolean
  onClose: () => void
  initial?: { name: string; href: string }
  onCreated?: (app: { id: string; name: string; href: string }) => void
}) {
  const { workspace, apps, categories, refresh } = useWorkspace()
  const [query, setQuery] = useState('')
  const [group, setGroup] = useState('All')
  const [custom, setCustom] = useState(false)
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState('')
  const [added, setAdded] = useState<string[]>([])
  const [created, setCreated] = useState<Record<string, string>>({})
  const [name, setName] = useState('')
  const [href, setHref] = useState('')
  const [icon, setIcon] = useState('home')
  const [categoryName, setCategoryName] = useState('')

  const needle = query.trim().toLowerCase()
  const groups = useMemo(() => {
    return suggestedApps
      .filter((category) => group === 'All' || group === 'Custom' || category.name === group)
      .map((category) => ({
        ...category,
        apps: category.apps.filter((app) => {
          if (!needle) return true
          return `${app.name} ${app.description} ${category.name}`.toLowerCase().includes(needle)
        }),
      }))
      .filter((category) => category.apps.length > 0)
  }, [group, needle])

  function present(app: { name: string; href: string }) {
    const key = app.name.trim().toLowerCase()
    return added.includes(key) || apps.some((item) => sameApp(item, app))
  }

  async function ensureCategory(label: string, description: string) {
    const key = label.trim().toLowerCase()
    if (!key) return null
    if (created[key]) return created[key]
    const existing = categories.find((item) => item.name.trim().toLowerCase() === key)
    if (existing) return existing.id
    const response = await fetch('/api/categories', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ workspaceId: workspace?.id, name: label.trim(), description }),
    })
    const data = await response.json()
    if (!response.ok) throw new Error(data.error || 'Could not add that group.')
    setCreated((current) => ({ ...current, [key]: data.id }))
    return data.id as string
  }

  async function addApp(app: SuggestedApp, categoryLabel: string, categoryDescription: string) {
    if (!workspace || present(app) || busy) return
    setBusy(app.name)
    setMessage('')
    try {
      const categoryId = await ensureCategory(categoryLabel, categoryDescription)
      const response = await fetch('/api/apps', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          workspaceId: workspace.id,
          categoryId,
          name: app.name,
          description: app.description,
          href: app.href,
          icon: app.icon,
          kind: 'link',
          sortOrder: apps.length,
        }),
      })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error || 'Could not add that app.')
      setAdded((current) => [...current, app.name.trim().toLowerCase()])
      setMessage(`${app.name} added.`)
      await refresh()
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Could not add that app.')
    } finally {
      setBusy('')
    }
  }

  async function addCustom(event: React.FormEvent) {
    event.preventDefault()
    if (!workspace) return
    const trimmed = href.trim()
    if (!/^https?:\/\//i.test(trimmed) && !trimmed.startsWith('/')) {
      setMessage('Use a full web address, or a path that starts with /.')
      return
    }
    const app = { name: name.trim(), description: '', href: trimmed, icon }
    if (present(app)) {
      setMessage(`${app.name} is already on the dashboard.`)
      return
    }
    setBusy(app.name)
    setMessage('')
    try {
      const categoryId = categoryName.trim()
        ? await ensureCategory(categoryName, 'Apps added for this business.')
        : null
      const response = await fetch('/api/apps', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          workspaceId: workspace.id,
          categoryId,
          name: app.name,
          description: '',
          href: app.href,
          icon: app.icon,
          kind: 'link',
          sortOrder: apps.length,
        }),
      })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error || 'Could not add that app.')
      setAdded((current) => [...current, app.name.toLowerCase()])
      setMessage(`${app.name} added.`)
      onCreated?.({ id: data.id, name: app.name, href: app.href })
      setName('')
      setHref('')
      setCategoryName('')
      await refresh()
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Could not add that app.')
    } finally {
      setBusy('')
    }
  }

  const wasOpen = useRef(false)
  useEffect(() => {
    if (open && !wasOpen.current && initial) {
      setCustom(true)
      setName(initial.name)
      setHref(initial.href)
    }
    wasOpen.current = open
  }, [open, initial])

  const categoryOptions: WorkspaceCategory[] = categories

  return (
    <Modal
      open={open}
      wide
      title="Add app"
      description="Choose a suggested app, or add one that is not on the list. Apps already on the dashboard are skipped."
      onDismiss={onClose}
      focusKey={custom ? 'custom' : 'catalog'}
    >
      <div className="flex gap-2 overflow-x-auto pb-1" role="group" aria-label="Catalog groups">
        <Chip active={!custom && group === 'All'} onClick={() => { setCustom(false); setGroup('All') }}>All</Chip>
        {suggestedApps.map((category) => (
          <Chip key={category.name} active={!custom && group === category.name} onClick={() => { setCustom(false); setGroup(category.name) }}>{category.name}</Chip>
        ))}
        <Chip active={custom} onClick={() => setCustom(true)}>Custom app</Chip>
      </div>

      {message && <p className="mt-3 text-sm text-ink" role="status">{message}</p>}

      {custom ? (
        <form onSubmit={addCustom} className="mt-4 space-y-3">
          <TextField label="Name" value={name} onChange={(event) => setName(event.target.value)} required />
          <TextField label="Web address" value={href} onChange={(event) => setHref(event.target.value)} placeholder="https://… or /book" required />
          <SelectField label="Icon" value={icon} onChange={(event) => setIcon(event.target.value)}>
            {APP_ICONS.map((item) => <option key={item} value={item}>{item}</option>)}
          </SelectField>
          <TextField
            label="Category (optional)"
            value={categoryName}
            onChange={(event) => setCategoryName(event.target.value)}
            placeholder="Email, Time keeping, …"
            list="app-categories"
          />
          <datalist id="app-categories">
            {categoryOptions.map((category) => <option key={category.id} value={category.name} />)}
            {suggestedApps.map((category) => <option key={category.name} value={category.name} />)}
          </datalist>
          <Button type="submit" disabled={Boolean(busy)}>{busy ? 'Adding…' : 'Add custom app'}</Button>
        </form>
      ) : (
        <div className="mt-4 space-y-5">
          <TextField type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search suggested apps" aria-label="Search suggested apps" />
          {groups.length === 0 && <p className="text-sm text-[#8ba7c7]">No suggested apps match that search.</p>}
          {groups.map((category) => (
            <section key={category.name} aria-labelledby={`suggest-${category.name}`}>
              <h3 id={`suggest-${category.name}`} className="text-sm font-semibold text-ink">{category.name}</h3>
              <p className="mt-0.5 text-sm text-[#8ba7c7]">{category.description}</p>
              <ul className="mt-2 divide-y divide-[rgba(56,189,248,0.28)] rounded-2xl border border-[rgba(56,189,248,0.28)]">
                {category.apps.map((app) => {
                  const already = present(app)
                  return (
                    <li key={`${category.name}-${app.name}`} className="flex items-center gap-3 px-3 py-3">
                      <span className="min-w-0 flex-1">
                        <span className="block font-medium text-ink">{app.name}</span>
                        <span className="block text-sm text-[#8ba7c7]">{app.description}</span>
                      </span>
                      <Button
                        type="button"
                        variant={already ? 'secondary' : 'primary'}
                        disabled={already || busy === app.name}
                        onClick={() => addApp(app, category.name, category.description)}
                      >
                        {already ? 'Added' : busy === app.name ? 'Adding…' : 'Add'}
                      </Button>
                    </li>
                  )
                })}
              </ul>
            </section>
          ))}
        </div>
      )}
    </Modal>
  )
}
