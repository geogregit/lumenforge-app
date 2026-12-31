'use client'

import { useState } from 'react'
import { APP_ICONS } from '@/components/AppIcon'
import { useWorkspace, type WorkspaceApp } from '@/components/WorkspaceProvider'
import { Button, Page, PageHeader, inputClass } from '@/components/ui'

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

  if (loading) return <p className="p-8 text-[#8ba7c7]">Loading…</p>
  if (!workspace || workspace.role !== 'admin') {
    return <p className="p-8 text-[#8ba7c7]">Only a business admin can edit apps.</p>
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
    <Page width="max-w-5xl">
      <PageHeader title="Edit apps" description="Change, reorder, or remove the apps on the dashboard. To add one, use Add app on the dashboard." />
      {message && <p className="mt-4 rounded-xl bg-[rgba(8,18,34,0.82)] px-4 py-3 text-sm shadow-sm">{message}</p>}

      <form onSubmit={save} className="mt-6 grid gap-3 rounded-2xl border border-[rgba(56,189,248,0.28)] bg-[rgba(8,18,34,0.82)] p-5 sm:grid-cols-2">
        <input className={inputClass} placeholder="Name" aria-label="Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
        <input className={inputClass} placeholder="Short description" aria-label="Short description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
        <input className={`${inputClass} sm:col-span-2`} placeholder="https://… or /book" aria-label="Address" value={form.href} onChange={(e) => setForm({ ...form, href: e.target.value })} />
        <select className={inputClass} aria-label="Kind" value={form.kind} onChange={(e) => setForm({ ...form, kind: e.target.value })}>
          <option value="link">Link</option>
          <option value="action">Action (automation)</option>
        </select>
        <select className={inputClass} aria-label="Icon" value={form.icon} onChange={(e) => setForm({ ...form, icon: e.target.value })}>
          {APP_ICONS.map((icon) => <option key={icon}>{icon}</option>)}
        </select>
        <select className={inputClass} aria-label="Group" value={form.categoryId} onChange={(e) => setForm({ ...form, categoryId: e.target.value })}>
          <option value="">No group</option>
          {categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
        </select>
        <div className="flex gap-2">
          <input className={`${inputClass} min-w-0 flex-1`} placeholder="New group name" aria-label="New group name" value={categoryName} onChange={(e) => setCategoryName(e.target.value)} />
          <Button type="button" variant="secondary" onClick={addCategory}>Add group</Button>
        </div>
        <input className={`${inputClass} sm:col-span-2`} placeholder="Optional logo image address" aria-label="Logo image address" value={form.logoUrl} onChange={(e) => setForm({ ...form, logoUrl: e.target.value })} />
        {form.kind === 'action' && (
          <input className={`${inputClass} sm:col-span-2`} placeholder="Automation address (kept on the server)" aria-label="Automation address" value={form.webhookUrl} onChange={(e) => setForm({ ...form, webhookUrl: e.target.value })} type="password" autoComplete="off" />
        )}
        <div className="sm:col-span-2">
          <Button type="submit">{form.id ? 'Save changes' : 'Add app'}</Button>
          {form.id && <Button type="button" variant="ghost" className="ml-3" onClick={() => setForm(empty)}>Cancel edit</Button>}
        </div>
      </form>

      <ul className="mt-8 space-y-3">
        {ordered.map((app, index) => (
          <li key={app.id} className="flex flex-wrap items-center gap-3 rounded-2xl border border-[rgba(56,189,248,0.28)] bg-[rgba(8,18,34,0.82)] p-4">
            <div className="min-w-0 flex-1">
              <p className="font-medium text-ink">{app.name}</p>
              <p className="text-sm text-[#8ba7c7]">{app.kind === 'action' ? 'Action' : app.href}{app.has_webhook ? ' · automation saved' : ''}</p>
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
            <button type="button" className="text-sm text-red-300" onClick={() => remove(app)}>Remove</button>
          </li>
        ))}
      </ul>
    </Page>
  )
}
