'use client'

import { useEffect, useState } from 'react'
import { useWorkspace } from '@/components/WorkspaceProvider'
import { Button, Card, Page, PageHeader, TextField } from '@/components/ui'

export default function Branding() {
  const { loading, workspace, refresh } = useWorkspace()
  const [form, setForm] = useState({
    name: '', tagline: '', logoOnDark: '', logoOnLight: '',
    colorBrand: '#1F4B3A', colorBrandForeground: '#F8F5F0', colorAccent: '#C4A574', colorCanvas: '#F4F1EB', colorInk: '#1C1917',
  })
  const [message, setMessage] = useState('')

  useEffect(() => {
    if (!workspace) return
    setForm({
      name: workspace.name,
      tagline: workspace.tagline,
      logoOnDark: workspace.logo_on_dark || '',
      logoOnLight: workspace.logo_on_light || '',
      colorBrand: workspace.color_brand,
      colorBrandForeground: workspace.color_brand_foreground,
      colorAccent: workspace.color_accent,
      colorCanvas: workspace.color_canvas,
      colorInk: workspace.color_ink,
    })
  }, [workspace])

  if (loading) return <p className="p-8 text-[#8ba7c7]">Loading…</p>
  if (!workspace || workspace.role !== 'admin') return <p className="p-8 text-[#8ba7c7]">Only a business admin can change the look.</p>
  const current = workspace

  async function save(event: React.FormEvent) {
    event.preventDefault()
    const response = await fetch('/api/workspace', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ workspaceId: current.id, ...form }),
    })
    const data = await response.json()
    setMessage(data.error || 'Branding saved.')
    await refresh()
  }

  return (
    <Page width="max-w-xl">
      <PageHeader title="Branding" description="The name, logo, and colors people see for this business." />
      <form onSubmit={save} className="mt-6">
        <Card className="space-y-3">
          <TextField label="Business name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          <TextField label="Tagline" value={form.tagline} onChange={(e) => setForm({ ...form, tagline: e.target.value })} />
          <TextField label="Logo for dark backgrounds" value={form.logoOnDark} onChange={(e) => setForm({ ...form, logoOnDark: e.target.value })} />
          <TextField label="Logo for light backgrounds" value={form.logoOnLight} onChange={(e) => setForm({ ...form, logoOnLight: e.target.value })} />
          <div className="grid grid-cols-2 gap-3">
            <Color label="Brand" value={form.colorBrand} onChange={(value) => setForm({ ...form, colorBrand: value })} />
            <Color label="Brand text" value={form.colorBrandForeground} onChange={(value) => setForm({ ...form, colorBrandForeground: value })} />
            <Color label="Accent" value={form.colorAccent} onChange={(value) => setForm({ ...form, colorAccent: value })} />
            <Color label="Page" value={form.colorCanvas} onChange={(value) => setForm({ ...form, colorCanvas: value })} />
          </div>
          <Button type="submit">Save branding</Button>
          {message && <p className="text-sm text-[#8ba7c7]">{message}</p>}
        </Card>
      </form>
    </Page>
  )
}

function Color({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  return (
    <label className="block text-sm font-medium text-ink">
      {label}
      <input type="color" className="mt-1 h-10 w-full rounded-lg border border-[rgba(56,189,248,0.28)] bg-[rgba(8,18,34,0.82)]" value={value} onChange={(e) => onChange(e.target.value)} />
    </label>
  )
}
