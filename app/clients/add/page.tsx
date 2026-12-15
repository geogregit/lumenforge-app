'use client'
import { createClient } from '@/lib/supabase'
import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useWorkspace } from '@/components/WorkspaceProvider'
import AddressFields from '@/components/AddressFields'
import { composeAddress, isValidZip } from '@/lib/address'
import { Button, Card, Page, PageHeader, TextField } from '@/components/ui'

export default function AddClient() {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [street, setStreet] = useState('')
  const [city, setCity] = useState('')
  const [state, setState] = useState('')
  const [zip, setZip] = useState('')
  const [status, setStatus] = useState('')
  const supabase = createClient()
  const { workspace } = useWorkspace()
  const router = useRouter()

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault()
    if (zip && !isValidZip(zip)) {
      setStatus('Enter a valid ZIP code, like 39401 or 39401-1234.')
      return
    }
    const { data: { user } } = await supabase.auth.getUser()
    const { error } = await supabase.from('Clients').insert({
      name,
      email,
      phone,
      street,
      city,
      state,
      zip,
      address: composeAddress(street, city, state, zip),
      user_ID: user?.id,
      workspace_id: workspace?.id,
    })
    if (error) setStatus(error.message)
    else router.push('/clients')
  }

  return (
    <Page width="max-w-lg">
      <PageHeader title="Add client" description="Save someone you check on, with the details you need for a visit." />
      <form onSubmit={handleSubmit} className="mt-6">
        <Card className="space-y-4">
          <TextField label="Name" value={name} onChange={(event) => setName(event.target.value)} required />
          <TextField label="Email" type="email" value={email} onChange={(event) => setEmail(event.target.value)} required />
          <TextField label="Phone" type="tel" value={phone} onChange={(event) => setPhone(event.target.value)} />
          <AddressFields
            street={street}
            city={city}
            state={state}
            zip={zip}
            onChange={(next) => {
              setStreet(next.street)
              setCity(next.city)
              setState(next.state)
              setZip(next.zip)
            }}
          />
          <Button type="submit" className="w-full">Add client</Button>
          {status && <p className="text-sm text-red-700">{status}</p>}
          <Link href="/clients" className="inline-block text-sm text-brand">Back to clients</Link>
        </Card>
      </form>
    </Page>
  )
}
