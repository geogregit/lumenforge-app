'use client'
import { createClient } from '@/lib/supabase'
import { useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import BrandMark from '@/components/BrandMark'
import { business } from '@/config/business'
import { friendlyAuthError } from '@/lib/auth-message'
import { enrollAuthenticator } from '@/lib/mfa'
import { Button, Card, Modal, TextField } from '@/components/ui'

export default function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [status, setStatus] = useState('')
  const [hideInactive, setHideInactive] = useState(false)
  const [mode, setMode] = useState<'login' | 'signup'>('login')
  const [code, setCode] = useState('')
  const [factorId, setFactorId] = useState('')
  const [destination, setDestination] = useState('/')
  const [offerMfa, setOfferMfa] = useState(false)
  const [qr, setQr] = useState('')
  const [secret, setSecret] = useState('')
  const [enrollId, setEnrollId] = useState('')
  const [mfaError, setMfaError] = useState('')
  const [busy, setBusy] = useState(false)
  const supabase = createClient()
  const router = useRouter()
  const params = useSearchParams()
  const inactive = !hideInactive && params.get('reason') === 'inactive'
  const unreachable = params.get('error') === 'unreachable'

  function clearInactiveReason() {
    setHideInactive(true)
    const url = new URL(window.location.href)
    if (!url.searchParams.has('reason')) return
    url.searchParams.delete('reason')
    const query = url.searchParams.toString()
    window.history.replaceState(null, '', url.pathname + (query ? `?${query}` : '') + url.hash)
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault()
    clearInactiveReason()
    setStatus('Loading...')
    setMfaError('')
    const next = new URLSearchParams(window.location.search).get('next')
    const nextDestination = next && next.startsWith('/') && !next.startsWith('//') ? next : '/'
    try {
      if (mode === 'signup') {
        const { data, error } = await supabase.auth.signUp({ email, password })
        if (error) setStatus(friendlyAuthError(error))
        else if (data.session) router.push(nextDestination)
        else setStatus('Account created. Check your email to confirm it, then sign in.')
        return
      }
      const { error } = await supabase.auth.signInWithPassword({ email, password })
      if (error) {
        setStatus(friendlyAuthError(error))
        return
      }
      const { data: level } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel()
      if (level?.nextLevel === 'aal2' && level.currentLevel !== 'aal2') {
        const { data: factors } = await supabase.auth.mfa.listFactors()
        const factor = factors?.totp?.find((item) => item.status === 'verified')
        if (factor) {
          setFactorId(factor.id)
          setDestination(nextDestination)
          setCode('')
          setStatus('')
          return
        }
      }
      setDestination(nextDestination)
      setOfferMfa(true)
      setStatus('')
    } catch (caught) {
      setStatus(friendlyAuthError(null, caught))
    }
  }

  async function startEnrollment() {
    setBusy(true)
    setMfaError('')
    const result = await enrollAuthenticator(supabase)
    setBusy(false)
    if (!result.ok) {
      setMfaError(result.message)
      return
    }
    setQr(result.qr)
    setSecret(result.secret)
    setEnrollId(result.id)
    setCode('')
  }

  async function confirmEnrollment(event: React.FormEvent) {
    event.preventDefault()
    setBusy(true)
    setMfaError('')
    const { data: challenge, error } = await supabase.auth.mfa.challenge({ factorId: enrollId })
    if (error || !challenge) {
      setBusy(false)
      setMfaError(error?.message || 'Could not start the authenticator check.')
      return
    }
    const { error: verifyError } = await supabase.auth.mfa.verify({ factorId: enrollId, challengeId: challenge.id, code })
    setBusy(false)
    if (verifyError) {
      setMfaError('That code did not match. Try again.')
      return
    }
    router.push(destination)
  }

  async function verifyChallenge(event: React.FormEvent) {
    event.preventDefault()
    setBusy(true)
    setMfaError('')
    const { data: challenge, error } = await supabase.auth.mfa.challenge({ factorId })
    if (error || !challenge) {
      setBusy(false)
      setMfaError(error?.message || 'Could not start the authenticator check.')
      return
    }
    const { error: verifyError } = await supabase.auth.mfa.verify({ factorId, challengeId: challenge.id, code })
    setBusy(false)
    if (verifyError) {
      setMfaError('That authenticator code is not correct.')
      return
    }
    router.push(destination)
  }

  async function skipOffer() {
    if (enrollId) await supabase.auth.mfa.unenroll({ factorId: enrollId })
    setOfferMfa(false)
    router.push(destination)
  }

  async function abandonChallenge() {
    setFactorId('')
    setCode('')
    setMfaError('')
    setOfferMfa(false)
    setStatus('Sign-in stopped. The authenticator code is required to continue.')
    await supabase.auth.signOut()
  }

  const challengeOpen = Boolean(factorId)
  const offerOpen = offerMfa && !factorId

  return (
    <div className="flex min-h-screen items-center justify-center bg-canvas p-4">
      <Card className="w-full max-w-md p-8">
        <div className="mb-2 flex justify-center">
          <BrandMark prominent surface="light" />
        </div>
        <p className="mb-6 text-center text-sm text-stone-600">{business.tagline}</p>
        <form onSubmit={handleSubmit} className="space-y-4">
          <TextField type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="Email" autoComplete="email" required />
          <TextField type="password" value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Password" autoComplete={mode === 'login' ? 'current-password' : 'new-password'} required />
          <Button type="submit" className="w-full py-3">{mode === 'login' ? 'Sign In' : 'Create Account'}</Button>
        </form>
        <button type="button" onClick={() => setMode(mode === 'login' ? 'signup' : 'login')} className="mt-4 w-full text-sm text-stone-600">
          {mode === 'login' ? 'Need an account? Sign up' : 'Already have an account? Sign in'}
        </button>
        {inactive && !status && (
          <p className="mt-4 text-center text-sm text-stone-700">You were signed out because there was no activity for 30 minutes.</p>
        )}
        {unreachable && !status && (
          <p className="mt-4 text-center text-sm text-stone-700">We could not reach the sign-in service. It may be paused. Try again, or ask the owner to start it.</p>
        )}
        {status && <p className="mt-4 text-center text-sm text-stone-700">{status}</p>}
      </Card>

      <Modal
        open={offerOpen}
        title="Add an authenticator app"
        description="Signed in. You can add an authenticator app now, or skip and do it later in Settings."
        onDismiss={skipOffer}
        focusKey={qr ? 'enroll-code' : 'enroll-offer'}
      >
        {qr ? (
          <form onSubmit={confirmEnrollment} className="space-y-3">
            <img src={qr} alt="Authenticator QR code" className="mx-auto h-40 w-40" />
            <p className="text-sm text-stone-600">If you cannot scan the code, enter this secret:</p>
            <p className="break-all rounded-xl bg-canvas px-3 py-2 text-sm tracking-wide text-ink">{secret}</p>
            <TextField value={code} onChange={(event) => setCode(event.target.value)} placeholder="6-digit code" inputMode="numeric" autoComplete="one-time-code" aria-label="6-digit code" required />
            {mfaError && <p role="alert" className="text-sm text-red-700">{mfaError}</p>}
            <Button type="submit" className="w-full" disabled={busy}>{busy ? 'Checking…' : 'Confirm authenticator'}</Button>
          </form>
        ) : (
          <div className="space-y-3">
            {mfaError && <p role="alert" className="text-sm text-red-700">{mfaError}</p>}
            <div className="flex flex-wrap gap-2">
              <Button type="button" variant="secondary" onClick={startEnrollment} disabled={busy}>{busy ? 'Starting…' : 'Set up authenticator'}</Button>
              <Button type="button" onClick={skipOffer}>Skip</Button>
            </div>
          </div>
        )}
      </Modal>

      <Modal
        open={challengeOpen}
        title="Enter your authenticator code"
        description="Enter the 6-digit code from your authenticator app. Closing this window signs you out."
        onDismiss={abandonChallenge}
        focusKey="challenge"
      >
        <form onSubmit={verifyChallenge} className="space-y-3">
          <TextField value={code} onChange={(event) => setCode(event.target.value)} placeholder="Authenticator code" inputMode="numeric" autoComplete="one-time-code" aria-label="Authenticator code" required />
          {mfaError && <p role="alert" className="text-sm text-red-700">{mfaError}</p>}
          <div className="flex flex-wrap gap-2">
            <Button type="submit" disabled={busy}>{busy ? 'Checking…' : 'Verify code'}</Button>
            <Button type="button" variant="secondary" onClick={abandonChallenge}>Cancel</Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
