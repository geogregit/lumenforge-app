'use client'
import { createClient } from '@/lib/supabase'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useWorkspace } from '@/components/WorkspaceProvider'
import { formatClientAddress } from '@/lib/address'

export default function Clients() {
  const [clients, setClients] = useState<any[]>([])
  const [search, setSearch] = useState('')
  const [pendingDelete, setPendingDelete] = useState<any>(null)
  const supabase = createClient()
  const { workspace } = useWorkspace()

  useEffect(() => { if (workspace?.id) loadClients() }, [workspace?.id])

  async function loadClients() {
    const { data } = await supabase.from('Clients').select('*').eq('workspace_id', workspace?.id).order('name')
    setClients(data || [])
  }

  async function deleteClient() {
    if (!pendingDelete) return
    const { error } = await supabase.from('Clients').delete().eq('ID', pendingDelete.ID)
    if (!error) {
      setClients((current) => current.filter((item) => item.ID !== pendingDelete.ID))
      setPendingDelete(null)
    }
  }

  const filtered = clients.filter(c =>
    c.name?.toLowerCase().includes(search.toLowerCase()) ||
    c.email?.toLowerCase().includes(search.toLowerCase()) ||
    c.phone?.includes(search)
  )

  return (
    <div className="p-6 max-w-4xl">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <h1 className="text-3xl font-bold text-gray-900">Clients</h1>
        <div className="flex gap-2">
          {workspace?.modules.includes('import') && (
            <Link href="/clients/import" className="border border-brand text-brand px-4 py-2 rounded-lg">
              Import clients
            </Link>
          )}
          <Link href="/clients/add" className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700">
            Add Client
          </Link>
        </div>
      </div>

      <input
        type="text"
        placeholder="Search clients..."
        value={search}
        onChange={e => setSearch(e.target.value)}
        className="w-full max-w-sm p-2 border rounded-lg mb-6"
      />

      <div className="space-y-3">
        {filtered.map(client => (
          <div key={client.ID} className="flex items-start gap-3 bg-white border rounded-xl p-4">
            <Link href={`/clients/${client.ID}`} className="min-w-0 flex-1 hover:opacity-80">
              <div className="font-medium text-gray-900">{client.name}</div>
              <div className="text-sm text-gray-600">
                {client.email} {client.phone && `• ${client.phone}`}
              </div>
              {formatClientAddress(client) && <div className="text-sm text-gray-500 mt-1">{formatClientAddress(client)}</div>}
            </Link>
            <button type="button" className="text-sm text-red-600" onClick={() => setPendingDelete(client)}>Delete</button>
          </div>
        ))}
        {filtered.length === 0 && (
          <p className="text-gray-500">No clients found.</p>
        )}
      </div>
      {pendingDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-sm rounded-xl bg-white p-6 shadow-xl">
            <p className="text-gray-900">Delete {pendingDelete.name}? This cannot be undone.</p>
            <div className="mt-4 flex justify-end gap-2">
              <button type="button" className="rounded border px-4 py-2" onClick={() => setPendingDelete(null)}>Cancel</button>
              <button type="button" className="rounded bg-red-600 px-4 py-2 text-white" onClick={deleteClient}>Delete</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
