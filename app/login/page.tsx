'use client'
import { createClient } from '@/lib/supabase'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import BrandMark from '@/components/BrandMark'
import { business } from '@/config/business'
import { friendlyAuthError } from '@/lib/auth-message'

export default function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [status, setStatus] = useState('')
  const [unreachable, setUnreachable] = useState(false)
  const [inactive, setInactive] = useState(false)
  const [mode, setMode] = useState<'login' | 'signup'>('login')
  const [code, setCode] = useState('')
  const [factorId, setFactorId] = useState('')
  const [destination, setDestination] = useState('/')
  const [offerMfa, setOfferMfa] = useState(false)
  const [qr, setQr] = useState('')
  const [enrollId, setEnrollId] = useState('')
  const supabase = createClient()
  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    setUnreachable(params.get('error') === 'unreachable')
    setInactive(params.get('reason') === 'inactive')
  }, [])
  const router = useRouter()

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setStatus('Loading...')
    const next = new URLSearchParams(window.location.search).get('next')
    const destination = next && next.startsWith('/') ? next : '/'
    try {
      if (mode === 'signup') {
        const { data, error } = await supabase.auth.signUp({ email, password })
        if (error) setStatus(friendlyAuthError(error))
        else if (data.session) router.push(destination)
        else setStatus('Account created. Check your email to confirm it, then sign in.')
      } else {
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
            setDestination(destination)
            setStatus('Enter the 6-digit code from your authenticator app.')
            return
          }
        }
        setDestination(destination)
        setOfferMfa(true)
        setStatus('')
      }
    } catch (caught) {
      setStatus(friendlyAuthError(null, caught))
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-canvas p-4">
      <div className="w-full max-w-md rounded-lg bg-white p-8 shadow-md">
        <div className="mb-2 flex justify-center">
          <BrandMark prominent surface="light" />
        </div>
        <p className="mb-6 text-center text-sm text-stone-600">{business.tagline}</p>
        <form onSubmit={handleSubmit} className="space-y-4">
          <input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="Email" className="w-full p-3 border rounded text-gray-900" required />
          <input type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="Password" className="w-full p-3 border rounded text-gray-900" required />
          <button type="submit" className="w-full rounded bg-brand p-3 font-medium text-brand-foreground">
            {mode === 'login' ? 'Sign In' : 'Create Account'}
          </button>
        </form>
        <button onClick={() => setMode(mode === 'login' ? 'signup' : 'login')} className="w-full mt-4 text-sm text-gray-600">
          {mode === 'login' ? 'Need an account? Sign up' : 'Already have an account? Sign in'}
        </button>
        {inactive && !status && (
          <p className="mt-4 text-sm text-center text-stone-700">You were signed out because there was no activity for 30 minutes.</p>
        )}
        {unreachable && !status && (
          <p className="mt-4 text-sm text-center text-stone-700">We could not reach the sign-in service. It may be paused. Try again, or ask the owner to start it.</p>
        )}
        {factorId && (
          <form onSubmit={async (event) => {
            event.preventDefault()
            const { data: challenge, error } = await supabase.auth.mfa.challenge({ factorId })
            if (error || !challenge) {
              setStatus(error?.message || 'Could not start the authenticator check.')
              return
            }
            const { error: verifyError } = await supabase.auth.mfa.verify({ factorId, challengeId: challenge.id, code })
            if (verifyError) setStatus('That authenticator code is not correct.')
            else router.push(destination)
          }} className="mt-4 space-y-3">
            <input value={code} onChange={(e) => setCode(e.target.value)} placeholder="Authenticator code" className="w-full rounded border p-3" inputMode="numeric" />
            <button className="w-full rounded bg-brand p-3 text-brand-foreground" type="submit">Verify code</button>
          </form>
        )}
        {offerMfa && !factorId && (
          <div className="mt-4 space-y-3 text-sm text-stone-700">
            <p>Signed in. You can add an authenticator app now, or skip and do it later in Settings.</p>
            {qr ? (
              <form onSubmit={async (event) => {
                event.preventDefault()
                const enrolled = await supabase.auth.mfa.listFactors()
                const pending = enrolled.data?.all?.find((item) => item.factor_type === 'totp' && item.status !== 'verified')
                const id = enrollId || pending?.id || ''
                const { data: challenge } = await supabase.auth.mfa.challenge({ factorId: id })
                const { error } = await supabase.auth.mfa.verify({ factorId: id, challengeId: challenge?.id || '', code })
                if (error) setStatus('That code did not match. Try again.')
                else router.push(destination)
              }} className="space-y-3">
                <img src={qr} alt="Authenticator QR code" className="mx-auto h-40 w-40" />
                <input value={code} onChange={(e) => setCode(e.target.value)} placeholder="6-digit code" className="w-full rounded border p-3" />
                <button className="w-full rounded bg-brand p-3 text-brand-foreground" type="submit">Confirm authenticator</button>
              </form>
            ) : (
              <div className="flex gap-2">
                <button type="button" className="rounded border px-3 py-2" onClick={async () => {
                  const { data, error } = await supabase.auth.mfa.enroll({ factorType: 'totp', friendlyName: 'Authenticator' })
                  if (error || !data) {
                    setStatus(error?.message || 'Authenticator setup is not enabled for this project yet.')
                    return
                  }
                  setQr(data.totp.qr_code)
                  setEnrollId(data.id)
                  setStatus(`If you cannot scan the code, enter this secret: ${data.totp.secret}`)
                }}>Set up authenticator</button>
                <button type="button" className="rounded bg-brand px-3 py-2 text-brand-foreground" onClick={() => router.push(destination)}>Skip</button>
              </div>
            )}
          </div>
        )}
        {status && <p className="mt-4 text-sm text-center text-gray-700">{status}</p>}
      </div>
    </div>
  )
}
