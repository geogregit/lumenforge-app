'use client'

import { createClient } from '@/lib/supabase'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { ACTIVITY_KEY, IDLE_TIMEOUT_MS, IDLE_WARNING_MS, LOGOUT_CHANNEL } from '@/lib/session'

export default function SessionTimeout() {
  const router = useRouter()
  const supabase = createClient()
  const [warn, setWarn] = useState(false)

  useEffect(() => {
    let channel: BroadcastChannel | null = null
    try {
      channel = new BroadcastChannel(LOGOUT_CHANNEL)
    } catch {
      channel = null
    }

    const markActivity = () => {
      const at = Date.now()
      localStorage.setItem(ACTIVITY_KEY, String(at))
      channel?.postMessage({ type: 'activity', at })
      setWarn(false)
    }

    let signedOut = false
    const signOut = async () => {
      if (signedOut) return
      signedOut = true
      localStorage.setItem(ACTIVITY_KEY, '0')
      channel?.postMessage({ type: 'logout' })
      await supabase.auth.signOut()
      router.push('/login?reason=inactive')
    }

    const check = () => {
      const last = Number(localStorage.getItem(ACTIVITY_KEY) || Date.now())
      const idle = Date.now() - last
      if (idle >= IDLE_TIMEOUT_MS) {
        signOut()
        return
      }
      setWarn(idle >= IDLE_TIMEOUT_MS - IDLE_WARNING_MS)
    }

    markActivity()
    const events = ['mousedown', 'keydown', 'scroll', 'touchstart', 'pointerdown']
    const onActivity = () => markActivity()
    events.forEach((event) => window.addEventListener(event, onActivity, { passive: true }))

    const onStorage = (event: StorageEvent) => {
      if (event.key === ACTIVITY_KEY && event.newValue === '0') signOut()
      else check()
    }
    window.addEventListener('storage', onStorage)
    channel?.addEventListener('message', (event) => {
      if (event.data?.type === 'logout') signOut()
      else check()
    })

    const timer = window.setInterval(check, 5000)
    return () => {
      events.forEach((event) => window.removeEventListener(event, onActivity))
      window.removeEventListener('storage', onStorage)
      window.clearInterval(timer)
      channel?.close()
    }
  }, [router, supabase])

  if (!warn) return null

  return (
    <div className="fixed bottom-4 left-1/2 z-50 w-[min(32rem,calc(100%-2rem))] -translate-x-1/2 rounded-2xl bg-ink px-4 py-3 text-sm text-white shadow-xl">
      You will be signed out in about a minute because there has been no activity.
      <button
        type="button"
        className="ml-3 rounded-lg bg-[rgba(8,18,34,0.82)] px-3 py-1 text-ink"
        onClick={() => {
          localStorage.setItem(ACTIVITY_KEY, String(Date.now()))
          setWarn(false)
        }}
      >
        Stay signed in
      </button>
    </div>
  )
}
