'use client'

import { useEffect, useState } from 'react'
import { useWorkspace } from '@/components/WorkspaceProvider'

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

  if (loading) return <p className="p-8 text-stone-500">Loading…</p>
  if (!workspace || workspace.role !== 'admin') return <p className="p-8">Only a business admin can change the look.</p>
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
    <form onSubmit={save} className="mx-auto max-w-xl px-4 py-8 sm:px-8">
      <h1 className="font-serif text-3xl text-ink">Branding</h1>
      <p className="mt-2 text-stone-600">The name, logo, and colors people see for this business.</p>
      <div className="mt-6 space-y-3 rounded-2xl border border-stone-200 bg-white p-5">
        <label className="block text-sm">Business name<input className="mt-1 w-full rounded-lg border px-3 py-2" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></label>
        <label className="block text-sm">Tagline<input className="mt-1 w-full rounded-lg border px-3 py-2" value={form.tagline} onChange={(e) => setForm({ ...form, tagline: e.target.value })} /></label>
        <label className="block text-sm">Logo for dark backgrounds<input className="mt-1 w-full rounded-lg border px-3 py-2" value={form.logoOnDark} onChange={(e) => setForm({ ...form, logoOnDark: e.target.value })} /></label>
        <label className="block text-sm">Logo for light backgrounds<input className="mt-1 w-full rounded-lg border px-3 py-2" value={form.logoOnLight} onChange={(e) => setForm({ ...form, logoOnLight: e.target.value })} /></label>
        <div className="grid grid-cols-2 gap-3">
          <Color label="Brand" value={form.colorBrand} onChange={(value) => setForm({ ...form, colorBrand: value })} />
          <Color label="Brand text" value={form.colorBrandForeground} onChange={(value) => setForm({ ...form, colorBrandForeground: value })} />
          <Color label="Accent" value={form.colorAccent} onChange={(value) => setForm({ ...form, colorAccent: value })} />
          <Color label="Page" value={form.colorCanvas} onChange={(value) => setForm({ ...form, colorCanvas: value })} />
        </div>
        <button className="rounded-lg bg-brand px-4 py-2 text-sm text-brand-foreground" type="submit">Save branding</button>
        {message && <p className="text-sm text-stone-600">{message}</p>}
      </div>
    </form>
  )
}

function Color({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  return (
    <label className="block text-sm">
      {label}
      <input type="color" className="mt-1 h-10 w-full" value={value} onChange={(e) => onChange(e.target.value)} />
    </label>
  )
}
