'use client'

import { useState } from 'react'
import { useWorkspace, type WorkspaceApp } from '@/components/WorkspaceProvider'

const ICONS = ['mail', 'calendar', 'chat', 'users', 'folder', 'calculator', 'kanban', 'badge', 'building', 'bell', 'settings', 'map', 'table', 'home']

const empty = {
  id: '',
  name: '',
  description: '',
  href: '',
  icon: 'home',
  logoUrl: '',
  categoryId: '',
  kind: 'link',
  webhookUrl: '',
}

export default function AppEditor() {
  const { loading, workspace, apps, categories, refresh } = useWorkspace()
  const [form, setForm] = useState(empty)
  const [message, setMessage] = useState('')
  const [categoryName, setCategoryName] = useState('')

  if (loading) return <p className="p-8 text-stone-500">Loading…</p>
  if (!workspace || workspace.role !== 'admin') {
    return <p className="p-8 text-stone-600">Only a business admin can edit apps.</p>
  }
  const current = workspace

  const ordered = [...apps].sort((a, b) => a.sort_order - b.sort_order)

  async function save(event: React.FormEvent) {
    event.preventDefault()
    setMessage('')
    const response = await fetch('/api/apps', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...form, workspaceId: current.id, categoryId: form.categoryId || null }),
    })
    const data = await response.json()
    setMessage(data.error || 'Saved.')
    if (response.ok) {
      setForm(empty)
      await refresh()
    }
  }

  async function remove(app: WorkspaceApp) {
    if (!confirm(`Remove ${app.name}?`)) return
    await fetch(`/api/apps/${app.id}`, { method: 'DELETE' })
    await refresh()
  }

  async function move(app: WorkspaceApp, direction: -1 | 1) {
    const ids = ordered.map((item) => item.id)
    const index = ids.indexOf(app.id)
    const next = index + direction
    if (next < 0 || next >= ids.length) return
    const swapped = [...ids]
    const [item] = swapped.splice(index, 1)
    swapped.splice(next, 0, item)
    await fetch('/api/apps', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ workspaceId: current.id, ids: swapped }),
    })
    await refresh()
  }

  async function addCategory() {
    if (!categoryName.trim()) return
    const response = await fetch('/api/categories', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ workspaceId: current.id, name: categoryName }),
    })
    const data = await response.json()
    if (data.id) setForm((current) => ({ ...current, categoryId: data.id }))
    setCategoryName('')
    await refresh()
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-8">
      <h1 className="font-serif text-3xl text-ink">Apps</h1>
      <p className="mt-2 text-stone-600">Add the websites and automations this business uses. Members will see them on the homepage.</p>
      {message && <p className="mt-4 rounded-xl bg-white px-4 py-3 text-sm shadow-sm">{message}</p>}

      <form onSubmit={save} className="mt-6 grid gap-3 rounded-2xl border border-stone-200 bg-white p-5 sm:grid-cols-2">
        <input className="rounded-lg border px-3 py-2" placeholder="Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
        <input className="rounded-lg border px-3 py-2" placeholder="Short description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
        <input className="rounded-lg border px-3 py-2 sm:col-span-2" placeholder="https://… or /book" value={form.href} onChange={(e) => setForm({ ...form, href: e.target.value })} />
        <select className="rounded-lg border px-3 py-2" value={form.kind} onChange={(e) => setForm({ ...form, kind: e.target.value })}>
          <option value="link">Link</option>
          <option value="action">Action (automation)</option>
        </select>
        <select className="rounded-lg border px-3 py-2" value={form.icon} onChange={(e) => setForm({ ...form, icon: e.target.value })}>
          {ICONS.map((icon) => <option key={icon}>{icon}</option>)}
        </select>
        <select className="rounded-lg border px-3 py-2" value={form.categoryId} onChange={(e) => setForm({ ...form, categoryId: e.target.value })}>
          <option value="">No group</option>
          {categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
        </select>
        <div className="flex gap-2">
          <input className="min-w-0 flex-1 rounded-lg border px-3 py-2" placeholder="New group name" value={categoryName} onChange={(e) => setCategoryName(e.target.value)} />
          <button type="button" className="rounded-lg border px-3 py-2 text-sm" onClick={addCategory}>Add group</button>
        </div>
        <input className="rounded-lg border px-3 py-2 sm:col-span-2" placeholder="Optional logo image address" value={form.logoUrl} onChange={(e) => setForm({ ...form, logoUrl: e.target.value })} />
        {form.kind === 'action' && (
          <input className="rounded-lg border px-3 py-2 sm:col-span-2" placeholder="Automation address (kept on the server)" value={form.webhookUrl} onChange={(e) => setForm({ ...form, webhookUrl: e.target.value })} type="password" autoComplete="off" />
        )}
        <div className="sm:col-span-2">
          <button className="rounded-lg bg-brand px-4 py-2 text-sm text-brand-foreground" type="submit">{form.id ? 'Save changes' : 'Add app'}</button>
          {form.id && <button type="button" className="ml-3 text-sm text-stone-500" onClick={() => setForm(empty)}>Cancel edit</button>}
        </div>
      </form>

      <ul className="mt-8 space-y-3">
        {ordered.map((app, index) => (
          <li key={app.id} className="flex flex-wrap items-center gap-3 rounded-2xl border border-stone-200 bg-white p-4">
            <div className="min-w-0 flex-1">
              <p className="font-medium text-ink">{app.name}</p>
              <p className="text-sm text-stone-500">{app.kind === 'action' ? 'Action' : app.href}{app.has_webhook ? ' · automation saved' : ''}</p>
            </div>
            <button type="button" className="text-sm" onClick={() => move(app, -1)} disabled={index === 0}>Up</button>
            <button type="button" className="text-sm" onClick={() => move(app, 1)} disabled={index === ordered.length - 1}>Down</button>
            <button type="button" className="text-sm text-brand" onClick={() => setForm({
              id: app.id,
              name: app.name,
              description: app.description,
              href: app.href,
              icon: app.icon,
              logoUrl: app.logo_url || '',
              categoryId: app.category_id || '',
              kind: app.kind,
              webhookUrl: '',
            })}>Edit</button>
            <button type="button" className="text-sm text-red-700" onClick={() => remove(app)}>Remove</button>
          </li>
        ))}
      </ul>
    </div>
  )
}
