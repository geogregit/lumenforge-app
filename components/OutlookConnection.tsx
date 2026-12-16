'use client'

import { useEffect, useState, useSyncExternalStore } from 'react'
import { Button, buttonClass } from '@/components/ui'

const MESSAGES: Record<string, string> = {
  connected: 'Outlook is connected. Email sends from that mailbox.',
  denied: 'Outlook was not connected.',
  state: 'That connection link had expired. Try Connect Outlook again.',
  sign_in: 'Sign in, then connect Outlook.',
  missing_code: 'Outlook did not return a code. Try again.',
  token_failed: 'Outlook did not finish connecting. Try again.',
  profile_failed: 'The mailbox address could not be read. Try Connect Outlook again.',
  not_configured: 'Outlook is not configured on the server yet.',
  missing_app: 'Outlook is not configured on the server yet.',
  missing_encryption: 'Token storage is not configured on the server yet, so Outlook was not saved.',
  db_failed: 'Outlook could not be saved. The token table may still need to be added.',
}

export default function OutlookConnection({ returnPath = '/settings' }: { returnPath?: '/settings' | '/help' }) {
  const [connected, setConnected] = useState(false)
  const [email, setEmail] = useState<string | null>(null)
  const message = useSyncExternalStore(
    () => () => {},
    () => {
      const code = new URLSearchParams(window.location.search).get('outlook') || ''
      return MESSAGES[code] || ''
    },
    () => '',
  )
  const [busy, setBusy] = useState(false)
  const [localMessage, setLocalMessage] = useState('')

  useEffect(() => {
    let cancelled = false
    fetch('/api/auth/microsoft')
      .then((response) => response.json())
      .then((data) => {
        if (cancelled) return
        setConnected(Boolean(data.connected))
        setEmail(data.email || null)
      })
      .catch(() => {
        if (!cancelled) setConnected(false)
      })
    return () => { cancelled = true }
  }, [])

  async function disconnect() {
    setBusy(true)
    const response = await fetch('/api/auth/microsoft', { method: 'DELETE' })
    const data = await response.json().catch(() => ({}))
    setBusy(false)
    if (!response.ok) {
      setLocalMessage(data.error || 'Could not disconnect Outlook.')
      return
    }
    setConnected(false)
    setEmail(null)
    setLocalMessage('Outlook is disconnected. Email will open your own mail app until you connect again.')
  }

  return (
    <div>
      <h2 className="font-serif text-xl text-ink">Outlook</h2>
      <p className="mt-1 text-sm text-stone-600">
        Connect the mailbox you want email to come from.
      </p>
      <TextingStatus />
      <div className="mt-4 flex flex-wrap items-center gap-3">
        {connected ? (
          <>
            <p className="text-sm text-ink">Connected{email ? ` as ${email}` : ''}.</p>
            <Button type="button" variant="secondary" onClick={disconnect} disabled={busy}>{busy ? 'Disconnecting…' : 'Disconnect'}</Button>
          </>
        ) : (
          <>
            <p className="text-sm text-stone-600">Not connected.</p>
            <a className={buttonClass()} href={`/api/auth/microsoft/start?next=${returnPath}`}>Connect Outlook</a>
          </>
        )}
      </div>
      {(localMessage || message) && <p className="mt-3 text-sm text-stone-600" role="status">{localMessage || message}</p>}
    </div>
  )
}

function TextingStatus() {
  const [configured, setConfigured] = useState<boolean | null>(null)
  useEffect(() => {
    let cancelled = false
    fetch('/api/sms')
      .then((response) => response.json())
      .then((data) => {
        if (!cancelled) setConfigured(Boolean(data.configured))
      })
      .catch(() => {
        if (!cancelled) setConfigured(false)
      })
    return () => { cancelled = true }
  }, [])
  if (configured === null) return null
  return (
    <p className="mt-2 text-sm text-stone-600">
      {configured
        ? 'Appointment confirmation texts are on. They come from the texting service, not your phone.'
        : 'Automatic appointment texts are not set up yet. A confirmation opens your phone’s messaging app and is not sent until you send it there.'}
    </p>
  )
}
