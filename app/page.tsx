'use client'

import { useEffect } from 'react'
import QuickLinks from '@/components/QuickLinks'
import { createClient } from '@/lib/supabase'

export default function Dashboard() {
  const supabase = createClient()

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!session) window.location.href = '/login'
    })
  }, [supabase])

  return <QuickLinks />
}
