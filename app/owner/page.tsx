'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useWorkspace } from '@/components/WorkspaceProvider'

const MODULES = [
  ['booking', 'Scheduling'],
  ['clients', 'Clients'],
  ['import', 'Spreadsheet import'],
  ['routes', 'Routes'],
  ['notifications', 'Notifications'],
] as const

type OwnerWorkspace = {
  id: string
  name: string
  slug: string
  workspace_modules?: { module_key: string; enabled: boolean }[]
}

export default function OwnerPanel() {
  const router = useRouter()
  const { loading, isPlatformOwner, refresh } = useWorkspace()
  const [workspaces, setWorkspaces] = useState<OwnerWorkspace[]>([])
  const [name, setName] = useState('')
  const [adminEmail, setAdminEmail] = useState('')
  const [memberEmail, setMemberEmail] = useState('')
  const [message, setMessage] = useState('')
  const [selected, setSelected] = useState<string>('')

  async function load() {
    const response = await fetch('/api/owner')
    const data = await response.json()
    setWorkspaces(data.workspaces || [])
  }

  useEffect(() => {
    if (isPlatformOwner) load()
  }, [isPlatformOwner])

  if (loading) return <p className="p-8 text-stone-500">Loading…</p>
  if (!isPlatformOwner) return <p className="p-8">This page is for the platform owner.</p>

  async function createBusiness(event: React.FormEvent) {
    event.preventDefault()
    setMessage('')
    const response = await fetch('/api/owner', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, adminEmail }),
    })
    const data = await response.json()
    if (!response.ok) {
      setMessage(data.error || 'Could not create the business.')
      return
    }
    setMessage(data.inviteUrl ? `Created. Invite link: ${window.location.origin}${data.inviteUrl}` : 'Created.')
    setName('')
    setAdminEmail('')
    await load()
    await refresh()
  }

  async function openWorkspace(id: string) {
    await fetch('/api/workspace', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ workspaceId: id }),
    })
    await refresh()
    router.push('/')
  }

  async function toggle(workspaceId: string, moduleKey: string, enabled: boolean) {
    await fetch('/api/owner', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ workspaceId, moduleKey, enabled }),
    })
    await load()
    await refresh()
  }

  const current = workspaces.find((item) => item.id === selected)

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-8">
      <h1 className="font-serif text-3xl text-ink">Owner</h1>
      <p className="mt-2 max-w-2xl text-stone-600">Create a business, invite its first admin, and turn tools on or off. Each business only sees its own apps and records.</p>

      <form onSubmit={createBusiness} className="mt-6 grid gap-3 rounded-2xl border border-stone-200 bg-white p-5 sm:grid-cols-2">
        <input className="rounded-lg border px-3 py-2" placeholder="Business name" value={name} onChange={(e) => setName(e.target.value)} required />
        <input className="rounded-lg border px-3 py-2" placeholder="First admin email" type="email" value={adminEmail} onChange={(e) => setAdminEmail(e.target.value)} />
        <button className="rounded-lg bg-brand px-4 py-2 text-sm text-brand-foreground sm:col-span-2 sm:w-fit" type="submit">Create business</button>
        {message && <p className="text-sm text-stone-700 sm:col-span-2">{message}</p>}
      </form>

      <ul className="mt-8 space-y-3">
        {workspaces.map((workspace) => (
          <li key={workspace.id} className="rounded-2xl border border-stone-200 bg-white p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="font-medium text-ink">{workspace.name}</p>
                <p className="text-sm text-stone-500">{workspace.slug}</p>
              </div>
              <div className="flex gap-2">
                <button type="button" className="rounded-lg border px-3 py-2 text-sm" onClick={() => setSelected(workspace.id)}>Tailor</button>
                <button type="button" className="rounded-lg bg-brand px-3 py-2 text-sm text-brand-foreground" onClick={() => openWorkspace(workspace.id)}>Open</button>
              </div>
            </div>
            {current?.id === workspace.id && (
              <div className="mt-4 space-y-3">
              <form className="flex flex-wrap gap-2" onSubmit={async (event) => {
                event.preventDefault()
                const response = await fetch('/api/owner', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ workspaceId: workspace.id, adminEmail: memberEmail, role: 'member' }),
                })
                const data = await response.json()
                setMessage(data.joined ? `${memberEmail} is now a member.` : data.error || 'Invite created.')
                setMemberEmail('')
              }}>
                <input className="rounded-lg border px-3 py-2 text-sm" placeholder="Member email" type="email" value={memberEmail} onChange={(e) => setMemberEmail(e.target.value)} required />
                <button className="rounded-lg border px-3 py-2 text-sm" type="submit">Add member</button>
              </form>
              <div className="grid gap-2 sm:grid-cols-2">
                {MODULES.map(([key, label]) => {
                  const enabled = workspace.workspace_modules?.some((item) => item.module_key === key && item.enabled) || false
                  return (
                    <label key={key} className="flex items-center justify-between rounded-xl border px-3 py-2 text-sm">
                      {label}
                      <input type="checkbox" checked={enabled} onChange={(e) => toggle(workspace.id, key, e.target.checked)} />
                    </label>
                  )
                })}
              </div>
              </div>
            )}
          </li>
        ))}
      </ul>
    </div>
  )
}
