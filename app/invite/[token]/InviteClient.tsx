'use client'

import { useState } from 'react'
import { useParams, useRouter } from 'next/navigation'

export default function InviteClient() {
  const params = useParams<{ token: string }>()
  const router = useRouter()
  const [message, setMessage] = useState('')

  async function accept() {
    const response = await fetch('/api/invites/accept', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token: params.token }),
    })
    const data = await response.json()
    if (!response.ok) {
      setMessage(data.error || 'Could not accept the invite.')
      return
    }
    if (data.workspaceId) {
      await fetch('/api/workspace', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ workspaceId: data.workspaceId }),
      })
    }
    router.push('/')
  }

  return (
    <div className="mx-auto max-w-md px-4 py-16 text-center">
      <h1 className="font-serif text-3xl text-ink">Join this business</h1>
      <p className="mt-3 text-stone-600">Accepting adds your account to the workspace with the role on the invite.</p>
      <button type="button" className="mt-6 rounded-lg bg-brand px-4 py-2 text-brand-foreground" onClick={accept}>Accept invite</button>
      {message && <p className="mt-4 text-sm text-red-700">{message}</p>}
    </div>
  )
}
