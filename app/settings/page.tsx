'use client'
import { createClient } from '@/lib/supabase'
import { business } from '@/config/business'
import { enrollAuthenticator } from '@/lib/mfa'
import { useEffect, useState, type ReactNode } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useWorkspace } from '@/components/WorkspaceProvider'
import OutlookConnection from '@/components/OutlookConnection'
import { useOnboarding } from '@/components/FirstRun'
import { Button, Card, Page, PageHeader, TextField, buttonClass } from '@/components/ui'

export default function Settings() {
  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [email, setEmail] = useState('')
  const [office, setOffice] = useState('')
  const [status, setStatus] = useState('')
  const [editing, setEditing] = useState(false)
  const supabase = createClient()
  const router = useRouter()
  const { isPlatformOwner } = useWorkspace()
  const { replayTour, openGuide } = useOnboarding()
  const [allayOff, setAllayOff] = useState(false)

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      try { setAllayOff(window.localStorage.getItem('allay_disabled_v1') === '1') } catch {}
    })
    return () => window.cancelAnimationFrame(frame)
  }, [])

  function toggleAllay() {
    const next = !allayOff
    setAllayOff(next)
    try { window.localStorage.setItem('allay_disabled_v1', next ? '1' : '0') } catch {}
    setStatus(next ? 'Allay is disabled on this device.' : 'Allay is enabled on this device.')
  }

  useEffect(() => {
    loadProfile()
  }, [])

  async function loadProfile() {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return
    setEmail(user.email || '')
    const { data } = await supabase.from('profiles').select('office_address, full_name').eq('id', user.id).single()
    if (data?.full_name) {
      const parts = data.full_name.split(' ')
      setFirstName(parts[0] || '')
      setLastName(parts.slice(1).join(' ') || '')
    }
    if (data?.office_address) setOffice(data.office_address)
  }

  async function saveProfile() {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return
    const fullName = `${firstName} ${lastName}`.trim()
    const { error } = await supabase.from('profiles').upsert({
      id: user.id,
      full_name: fullName,
      office_address: office,
    })
    setStatus(error ? error.message : 'Saved')
    setEditing(false)
    setTimeout(() => setStatus(''), 3000)
  }

  async function endAllSessions() {
    await supabase.auth.signOut({ scope: 'global' })
    router.push('/login')
  }

  return (
    <Page width="max-w-4xl">
      <PageHeader
        eyebrow={business.name}
        title="Account"
        description="Your profile and how you sign in."
        actions={editing ? (
          <Button type="button" onClick={saveProfile}>Save changes</Button>
        ) : (
          <Button type="button" onClick={() => setEditing(true)}>Edit profile</Button>
        )}
      />

      <div className="mt-8 grid gap-6 md:grid-cols-2">
        <Card>
          <h2 className="font-sans text-xl text-ink">Personal information</h2>
          <div className="mt-4 space-y-4 text-sm">
            <ProfileRow label="First name">
              {editing ? (
                <TextField value={firstName} onChange={(event) => setFirstName(event.target.value)} aria-label="First name" className="w-44 py-2" />
              ) : (
                <span className="text-ink">{firstName || '—'}</span>
              )}
            </ProfileRow>
            <ProfileRow label="Last name">
              {editing ? (
                <TextField value={lastName} onChange={(event) => setLastName(event.target.value)} aria-label="Last name" className="w-44 py-2" />
              ) : (
                <span className="text-ink">{lastName || '—'}</span>
              )}
            </ProfileRow>
            <ProfileRow label="Primary email">
              <span className="text-ink">{email}</span>
            </ProfileRow>
            <ProfileRow label="Office address">
              {editing ? (
                <TextField value={office} onChange={(event) => setOffice(event.target.value)} aria-label="Office address" className="w-44 py-2" />
              ) : (
                <span className="max-w-[12rem] truncate text-right text-ink">{office || '—'}</span>
              )}
            </ProfileRow>
          </div>
        </Card>

        <Card>
          <h2 className="font-sans text-xl text-ink">Security</h2>
          <p className="mt-1 text-sm text-[#8ba7c7]">Manage how you sign in to {business.name}</p>
          <div className="mt-4 space-y-4 text-sm">
            <div className="flex items-center justify-between gap-3 border-t border-[rgba(56,189,248,0.28)] pt-3">
              <span className="text-ink">Password</span>
              <a className={buttonClass('secondary', 'px-3 py-1 text-xs')} href="mailto:green.george@live.com?subject=Password%20Reset">Reset</a>
            </div>
            <div className="flex items-center justify-between gap-3 border-t border-[rgba(56,189,248,0.28)] pt-3">
              <span className="text-ink">Email verification</span>
              <span className="text-xs font-medium text-brand">Verified</span>
            </div>
            <div className="border-t border-[rgba(56,189,248,0.28)] pt-3" id="mfa">
              <MfaSetup />
            </div>
            <div className="border-t border-[rgba(56,189,248,0.28)] pt-3">
              <Button type="button" variant="danger" onClick={endAllSessions}>End all sessions</Button>
            </div>
          </div>
        </Card>
      </div>

      <div className="mt-6 grid gap-6 md:grid-cols-2">
        <Card>
          <h2 className="font-sans text-xl text-ink">Appearance</h2>
          <p className="mt-1 text-sm text-[#8ba7c7]">Choose the bright App Store look or the current dark theme.</p>
          <div className="mt-4">
            <Link href="/settings/appearance" className={buttonClass('secondary')}>Appearance</Link>
          </div>
        </Card>
        <Card>
          <OutlookConnection />
        </Card>
        <Card>
          <h2 className="font-sans text-xl text-ink">Allay</h2>
          <p className="mt-1 text-sm text-[#8ba7c7]">Disable Allay turns off her greeting, the tour, and the setup offer on this device.</p>
          <div className="mt-4">
            <Button type="button" variant="secondary" data-testid="disable-allay" onClick={toggleAllay}>
              {allayOff ? 'Enable Allay' : 'Disable Allay'}
            </Button>
          </div>
        </Card>
        <Card>
          <h2 className="font-sans text-xl text-ink">Help</h2>
          <p className="mt-1 text-sm text-[#8ba7c7]">Walk through the sidebar again, or open the get-started guide.</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Button type="button" variant="secondary" onClick={replayTour}>Replay the tour</Button>
            <Button type="button" onClick={openGuide}>Get-started guide</Button>
            <Link href="/help" className={buttonClass('secondary')}>Help page</Link>
          </div>
        </Card>
      </div>

      {isPlatformOwner && (
        <p className="mt-6 text-sm text-[#8ba7c7]">
          <Link href="/owner" className="font-medium text-brand underline-offset-2 hover:underline">Platform tools</Link>
          {' '}— switch businesses, turn tools on or off, and invite people.
        </p>
      )}

      {status && <p className="mt-4 text-sm text-brand">{status}</p>}
    </Page>
  )
}

function ProfileRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="text-[#8ba7c7]">{label}</span>
      {children}
    </div>
  )
}

function MfaSetup() {
  const supabase = createClient()
  const [factors, setFactors] = useState<{ id: string; status: string }[]>([])
  const [qr, setQr] = useState('')
  const [secret, setSecret] = useState('')
  const [factorId, setFactorId] = useState('')
  const [code, setCode] = useState('')
  const [message, setMessage] = useState('')

  async function refresh() {
    const { data } = await supabase.auth.mfa.listFactors()
    setFactors(data?.totp || [])
  }

  useEffect(() => { refresh() }, [])

  const verified = factors.find((factor) => factor.status === 'verified')

  return (
    <div className="space-y-3">
      <p className="font-medium text-ink">Authenticator app</p>
      {verified ? (
        <Button type="button" variant="secondary" className="px-3 py-1 text-xs" onClick={async () => {
          const { data: challenge } = await supabase.auth.mfa.challenge({ factorId: verified.id })
          const entered = window.prompt('Enter a current authenticator code to turn it off')
          if (!entered || !challenge) return
          const { error: verifyError } = await supabase.auth.mfa.verify({ factorId: verified.id, challengeId: challenge.id, code: entered })
          if (verifyError) {
            setMessage('That code was not correct.')
            return
          }
          const { error } = await supabase.auth.mfa.unenroll({ factorId: verified.id })
          setMessage(error ? error.message : 'Authenticator turned off.')
          setQr('')
          setSecret('')
          refresh()
        }}>Turn off</Button>
      ) : (
        <Button type="button" variant="secondary" className="px-3 py-1 text-xs" onClick={async () => {
          const result = await enrollAuthenticator(supabase)
          if (!result.ok) {
            setMessage(result.message)
            return
          }
          setFactorId(result.id)
          setQr(result.qr)
          setSecret(result.secret)
          setMessage('')
        }}>Set up</Button>
      )}
      {qr && (
        <form className="space-y-2" onSubmit={async (event) => {
          event.preventDefault()
          const { data: challenge, error } = await supabase.auth.mfa.challenge({ factorId })
          if (error || !challenge) {
            setMessage(error?.message || 'Could not start verification.')
            return
          }
          const { error: verifyError } = await supabase.auth.mfa.verify({ factorId, challengeId: challenge.id, code })
          setMessage(verifyError ? 'That code did not match.' : 'Authenticator is on. You will need a code the next time you sign in.')
          if (!verifyError) {
            setQr('')
            setSecret('')
            refresh()
          }
        }}>
          <img src={qr} alt="Authenticator QR code" className="h-36 w-36" />
          {secret && (
            <p className="text-xs text-[#8ba7c7]">
              Manual secret: <span className="break-all text-ink">{secret}</span>
            </p>
          )}
          <TextField value={code} onChange={(event) => setCode(event.target.value)} placeholder="6-digit code" aria-label="6-digit code" inputMode="numeric" className="py-2" />
          <Button type="submit" variant="secondary" className="px-3 py-1 text-xs">Confirm code</Button>
        </form>
      )}
      {message && <p className="text-xs text-[#8ba7c7]">{message}</p>}
    </div>
  )
}
