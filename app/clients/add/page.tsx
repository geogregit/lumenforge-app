'use client'
import { createClient } from '@/lib/supabase'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useWorkspace } from '@/components/WorkspaceProvider'
import AddressFields from '@/components/AddressFields'
import { composeAddress, isValidZip } from '@/lib/address'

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

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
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
    <div className="p-6 max-w-lg">
      <h1 className="text-2xl font-bold mb-6">Add Client</h1>
      <form onSubmit={handleSubmit} className="space-y-4">
        <input type="text" placeholder="Name" value={name} onChange={e => setName(e.target.value)} required className="w-full p-2 border rounded" />
        <input type="email" placeholder="Email" value={email} onChange={e => setEmail(e.target.value)} required className="w-full p-2 border rounded" />
        <input type="tel" placeholder="Phone" value={phone} onChange={e => setPhone(e.target.value)} className="w-full p-2 border rounded" />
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
        <button type="submit" className="w-full bg-blue-600 text-white p-2 rounded">Add Client</button>
        {status && <p className="text-sm text-red-600">{status}</p>}
      </form>
    </div>
  )
}
