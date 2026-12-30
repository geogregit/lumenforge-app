'use client'
import { createClient } from '@/lib/supabase'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useWorkspace } from '@/components/WorkspaceProvider'
import { formatClientAddress } from '@/lib/address'
import { Button, Card, EmptyState, Modal, Page, PageHeader, TextField, buttonClass } from '@/components/ui'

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
    <Page width="max-w-4xl">
      <PageHeader
        title="Clients"
        description="Check on your clients and their details."
        actions={(
          <>
            {workspace?.modules.includes('import') && (
              <Link href="/clients/import" className={buttonClass('secondary')}>Import clients</Link>
            )}
            <Link href="/clients/add" className={buttonClass()}>Add client</Link>
          </>
        )}
      />

      <div className="mt-6 max-w-sm">
        <TextField type="search" placeholder="Search clients" aria-label="Search clients" value={search} onChange={(event) => setSearch(event.target.value)} />
      </div>

      <div className="mt-6 space-y-3">
        {filtered.map((client) => (
          <Card key={client.ID} className="flex items-start gap-3 p-4">
            <Link href={`/clients/${client.ID}`} className="min-w-0 flex-1">
              <div className="font-medium text-ink">{client.name}</div>
              <div className="text-sm text-[#8ba7c7]">
                {client.email} {client.phone && `• ${client.phone}`}
              </div>
              {formatClientAddress(client) && <div className="mt-1 text-sm text-[#8ba7c7]">{formatClientAddress(client)}</div>}
            </Link>
            <Button type="button" variant="danger" onClick={() => setPendingDelete(client)}>Delete</Button>
          </Card>
        ))}
        {clients.length === 0 && (
          <EmptyState action={(
            <>
              <Link href="/clients/add" className={buttonClass()}>Add client</Link>
              {workspace?.modules.includes('import') && (
                <Link href="/clients/import" className={buttonClass('secondary')}>Import a list</Link>
              )}
            </>
          )}>
            {workspace?.modules.includes('import')
              ? 'No clients yet. Add your first client or import a list.'
              : 'No clients yet. Add your first client.'}
          </EmptyState>
        )}
        {clients.length > 0 && filtered.length === 0 && (
          <p className="rounded-2xl border border-dashed border-[rgba(56,189,248,0.28)] bg-[rgba(8,18,34,0.82)] px-6 py-10 text-center text-[#8ba7c7]">No clients match that search.</p>
        )}
      </div>

      <Modal
        open={Boolean(pendingDelete)}
        title="Delete this client?"
        description={pendingDelete ? `${pendingDelete.name} will be removed. This cannot be undone.` : undefined}
        onDismiss={() => setPendingDelete(null)}
      >
        <div className="flex justify-end gap-2">
          <Button type="button" variant="secondary" onClick={() => setPendingDelete(null)}>Cancel</Button>
          <Button type="button" variant="danger" onClick={deleteClient}>Delete</Button>
        </div>
      </Modal>
    </Page>
  )
}
