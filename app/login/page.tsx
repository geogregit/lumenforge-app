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
        if (error) setStatus(friendlyAuthError(error))
        else router.push(destination)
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
        {status && <p className="mt-4 text-sm text-center text-gray-700">{status}</p>}
      </div>
    </div>
  )
}
