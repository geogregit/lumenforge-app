'use client'

import { useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import BrandMark from '@/components/BrandMark'
import { Button, Card, Page, PageHeader } from '@/components/ui'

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
    <Page width="max-w-md">
      <Card className="text-center">
        <div className="mb-4 flex justify-center"><BrandMark prominent /></div>
        <PageHeader title="Join this business" description="Accepting adds your account to the workspace with the role on the invite." />
        <Button type="button" className="mt-6" onClick={accept}>Accept invite</Button>
        {message && <p className="mt-4 text-sm text-red-300">{message}</p>}
      </Card>
    </Page>
  )
}
