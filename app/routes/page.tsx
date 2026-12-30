'use client'

import { createClient } from '@/lib/supabase'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useWorkspace } from '@/components/WorkspaceProvider'
import { EmptyState, buttonClass } from '@/components/ui'

export default function Routes() {
  const [clients, setClients] = useState<any[]>([])
  const [selected, setSelected] = useState<string[]>([])
  const [search, setSearch] = useState('')
  const [startTime, setStartTime] = useState('08:00')
  const [sortBy, setSortBy] = useState<'closest' | 'furthest'>('closest')
  const [preview, setPreview] = useState<any[]>([])
  const [loading, setLoading] = useState(false)
  const supabase = createClient()
  const { workspace } = useWorkspace()

  useEffect(() => {
    if (workspace?.id) loadClients()
  }, [workspace?.id])

  async function loadClients() {
    const { data } = await supabase.from('Clients').select('*').eq('workspace_id', workspace?.id)
    setClients(data || [])
  }

  function toggleClient(id: string) {
    setSelected(prev =>
      prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]
    )
  }

  const filteredClients = clients.filter(c =>
    c.name?.toLowerCase().includes(search.toLowerCase()) ||
    c.phone?.includes(search) ||
    c.email?.toLowerCase().includes(search.toLowerCase())
  )

  async function generateRoute() {
    if (selected.length === 0) return
    setLoading(true)
    const ordered = clients.filter(c => selected.includes(c.ID))
    setPreview(ordered)
    setLoading(false)
  }

  return (
    <div className="py-6">
      <div className="max-w-lg mx-auto px-4">
        <h1 className="font-sans text-3xl font-semibold tracking-tight text-ink mb-8">Routes</h1>

        <div className="mb-6">
          <div className="flex items-center justify-between mb-2">
            <label className="block text-sm font-medium text-ink">Clients</label>
            <Link
              href="/clients"
              className="text-sm bg-brand text-brand-foreground hover:opacity-90 font-medium py-1.5 px-3 rounded-lg shadow transition"
            >
              Add Client
            </Link>
          </div>

          <input
            type="text"
            placeholder="Search clients..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="w-full mb-3 p-3 rounded-xl border border-[rgba(56,189,248,0.28)] bg-[rgba(8,18,34,0.82)] text-ink shadow-sm focus:border-brand focus:ring-2 focus:ring-brand/20"
          />

          <div className="max-h-72 overflow-y-auto space-y-3 pr-1 border border-[rgba(56,189,248,0.28)] rounded-2xl p-3 bg-[rgba(8,18,34,0.82)]">
            {clients.length === 0 ? (
              <EmptyState action={(
                <>
                  <Link href="/clients/add" className={buttonClass()}>Add client</Link>
                  {workspace?.modules.includes('import') && <Link href="/clients/import" className={buttonClass('secondary')}>Import a list</Link>}
                </>
              )}>
                No clients yet. Add your first client or import a list.
              </EmptyState>
            ) : filteredClients.length === 0 ? (
              <p className="text-sm text-[#8ba7c7] text-center py-6">No clients found</p>
            ) : (
              filteredClients.map(client => {
                const isSelected = selected.includes(client.ID)
                const missingPhone = !client.phone
                const missingEmail = !client.email
                return (
                  <button
                    key={client.ID}
                    type="button"
                    onClick={() => toggleClient(client.ID)}
                    className={`w-full text-left p-4 rounded-xl border-2 transition-all duration-200 ${
                      isSelected
                        ? 'border-brand bg-brand/10 shadow-sm'
                        : 'border-[rgba(56,189,248,0.28)] bg-[rgba(8,18,34,0.82)] shadow-sm hover:shadow-md'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-medium text-ink">{client.name}</p>
                        {missingPhone && (
                          <p className="text-sm text-red-600 mt-0.5">Missing phone number</p>
                        )}
                        {missingEmail && (
                          <p className="text-sm text-red-600">Missing email</p>
                        )}
                      </div>
                      <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center flex-shrink-0 ${
                        isSelected ? 'border-brand bg-brand' : 'border-[rgba(56,189,248,0.28)]'
                      }`}>
                        {isSelected && (
                          <svg className="w-3 h-3 text-brand-foreground" fill="currentColor" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                          </svg>
                        )}
                      </div>
                    </div>
                  </button>
                )
              })
            )}
          </div>
        </div>

        <div className="bg-[rgba(8,18,34,0.82)] rounded-2xl shadow-sm border border-[rgba(56,189,248,0.28)] p-6 mb-6">
          <h2 className="text-lg font-medium text-ink mb-4">Appointments</h2>
          <EmptyState action={<Link href="/book" className={buttonClass()}>Schedule a visit</Link>}>
            No appointments on this page yet. Schedule a visit when you are ready.
          </EmptyState>
        </div>

        <div className="bg-[rgba(8,18,34,0.82)] rounded-2xl shadow-sm border border-[rgba(56,189,248,0.28)] p-6 mb-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-ink mb-1">Start time</label>
            <input
              type="time"
              value={startTime}
              onChange={e => setStartTime(e.target.value)}
              className="w-full p-3 rounded-xl border border-[rgba(56,189,248,0.28)] bg-[rgba(8,18,34,0.82)] text-ink shadow-sm focus:border-brand focus:ring-2 focus:ring-brand/20"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-ink mb-1">Sort route by</label>
            <select
              value={sortBy}
              onChange={e => setSortBy(e.target.value as 'closest' | 'furthest')}
              className="w-full p-3 rounded-xl border border-[rgba(56,189,248,0.28)] bg-[rgba(8,18,34,0.82)] text-ink shadow-sm focus:border-brand focus:ring-2 focus:ring-brand/20"
            >
              <option value="closest">Closest to office first</option>
              <option value="furthest">Furthest from office first</option>
            </select>
          </div>

          <button
            onClick={generateRoute}
            disabled={selected.length === 0 || loading}
            className="w-full bg-brand text-brand-foreground hover:opacity-90 disabled:opacity-50 font-medium py-3 rounded-xl shadow-md transition"
          >
            {loading ? 'Generating...' : 'Generate Route'}
          </button>
        </div>

        {preview.length > 0 && (
          <div className="bg-[rgba(8,18,34,0.82)] rounded-2xl shadow-sm border border-[rgba(56,189,248,0.28)] p-6">
            <h2 className="text-lg font-medium text-ink mb-4">Route Preview</h2>
            <div className="space-y-3">
              {preview.map((stop, i) => (
                <div key={stop.ID} className="p-4 bg-canvas rounded-xl border border-[rgba(56,189,248,0.28)]">
                  <p className="font-semibold text-ink">{i + 1}. {stop.name}</p>
                  <p className="text-sm text-[#8ba7c7]">{stop.address}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
