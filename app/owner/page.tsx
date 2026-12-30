'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useWorkspace } from '@/components/WorkspaceProvider'
import { Button, Card, Page, PageHeader, TextField } from '@/components/ui'

const MODULES = [
  ['booking', 'Scheduling'],
  ['clients', 'Clients'],
  ['import', 'Import clients'],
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

  if (loading) return <p className="p-8 text-[#8ba7c7]">Loading…</p>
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
      setMessage(data.error || 'Could not add the workspace.')
      return
    }
    setMessage(data.inviteUrl ? `Workspace added. Invite link: ${window.location.origin}${data.inviteUrl}` : 'Workspace added.')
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
    <Page width="max-w-5xl">
      <PageHeader
        title="Platform tools"
        description="These are established businesses. Open one to tailor its apps, invite its people, and turn tools on or off. Each business is set up by hand and only sees its own records."
      />

      <form onSubmit={createBusiness} className="mt-6">
        <Card className="grid gap-3 sm:grid-cols-2">
          <h2 className="font-sans text-xl text-ink sm:col-span-2">Add a workspace</h2>
          <TextField placeholder="Business name" aria-label="Business name" value={name} onChange={(e) => setName(e.target.value)} required />
          <TextField placeholder="First admin email" aria-label="First admin email" type="email" value={adminEmail} onChange={(e) => setAdminEmail(e.target.value)} />
          <Button className="sm:w-fit" type="submit">Add workspace</Button>
          {message && <p className="text-sm text-[#8ba7c7] sm:col-span-2">{message}</p>}
        </Card>
      </form>

      <ul className="mt-8 space-y-3">
        {workspaces.map((workspace) => (
          <li key={workspace.id}>
            <Card>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="font-medium text-ink">{workspace.name}</p>
                  <p className="text-sm text-[#8ba7c7]">{workspace.slug}</p>
                </div>
                <div className="flex gap-2">
                  <Button type="button" variant="secondary" onClick={() => setSelected(workspace.id)}>Tailor</Button>
                  <Button type="button" onClick={() => openWorkspace(workspace.id)}>Open</Button>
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
                    <TextField className="w-auto min-w-48" placeholder="Member email" aria-label="Member email" type="email" value={memberEmail} onChange={(e) => setMemberEmail(e.target.value)} required />
                    <Button variant="secondary" type="submit">Add member</Button>
                  </form>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {MODULES.map(([key, label]) => {
                      const enabled = workspace.workspace_modules?.some((item) => item.module_key === key && item.enabled) || false
                      return (
                        <label key={key} className="flex items-center justify-between rounded-xl border border-[rgba(56,189,248,0.28)] px-3 py-2 text-sm text-ink">
                          {label}
                          <input type="checkbox" checked={enabled} onChange={(e) => toggle(workspace.id, key, e.target.checked)} />
                        </label>
                      )
                    })}
                  </div>
                </div>
              )}
            </Card>
          </li>
        ))}
      </ul>
    </Page>
  )
}
