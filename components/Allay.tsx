'use client'

import { usePathname } from 'next/navigation'
import { AllayProvider } from '@/src/allay'
import { SPEECH_VOICE } from '@/lib/allayVoice'
import { demoAllayHelpReply } from '@/lib/allay-help'
import { fetchAllaySpeech, loadVoiceMode } from '@/lib/client/voiceMode'
import { storeKnowledgeText } from '@/lib/app-store'
import { isDemoAllayPath, isHomePath, isPublicPath, isQuietAllayPath } from '@/lib/public-routes'
import { createClient } from '@/lib/supabase'
import { useEffect, useState } from 'react'

const PAGE_HELP: Record<string, { title: string; summary: string }> = {
  '/': { title: 'Dashboard', summary: 'Apps and shortcuts for this business.' },
  '/book': { title: 'Schedule Appointment', summary: 'Book a visit and check the day.' },
  '/clients': { title: 'Clients', summary: 'The list of people this business checks on.' },
  '/clients/add': { title: 'Add a client', summary: 'Add one person at a time.' },
  '/clients/list': { title: 'Client list', summary: 'Browse saved clients.' },
  '/clients/import': { title: 'Import spreadsheet', summary: 'Bring in a client list from a file.' },
  '/import': { title: 'Import', summary: 'Bring in client records from a file.' },
  '/routes': { title: 'Routes', summary: 'Plan the order of visits.' },
  '/notifications': { title: 'Notifications', summary: 'Updates and requests.' },
  '/settings': { title: 'Settings', summary: 'Account, sign-in, and connected apps.' },
  '/help': { title: 'Help', summary: 'Tour, guide, and where to go.' },
  '/apps': { title: 'App Store', summary: storeKnowledgeText() },
  '/apps/study': { title: 'Study lessons', summary: 'Build a short narrated study plan.' },
  '/dashboard/demo': { title: 'Guest demo', summary: 'Sample business dashboard for visitors.' },
  '/apps/edit': { title: 'Edit apps', summary: 'Add or change the apps on the dashboard.' },
  '/branding': { title: 'Branding', summary: 'Business name, logo, and colors.' },
  '/owner': { title: 'Platform tools', summary: 'Create a workspace and invite its first admin.' },
  '/login': { title: 'Sign in', summary: 'Sign in or create an account.' },
}

function pageContext(pathname: string) {
  if (PAGE_HELP[pathname]) return { view: pathname, ...PAGE_HELP[pathname] }
  if (pathname.startsWith('/clients/')) return { view: pathname, title: 'Client profile', summary: 'Contact details, documents, visit notes, and messages.' }
  if (pathname.startsWith('/invite/')) return { view: pathname, title: 'Invite', summary: 'Accept an invite to join a business.' }
  return { view: pathname || '/', title: 'ALLAYABODE', summary: 'George Green\'s business dashboard.' }
}

async function synthesizeAllaySpeech(text: string): Promise<string | null> {
  return fetchAllaySpeech(text, 'English', 3)
}

async function synthesizeDemoSpeech(text: string): Promise<string | null> {
  const clean = text.replace(/\s+/g, ' ').trim().slice(0, 700)
  if (clean.length < 2) return null
  try {
    const response = await fetch('/api/demo/tts', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ text: clean, voice: 'coral', language: 'English' }),
    })
    const type = response.headers.get('content-type') ?? ''
    if (!response.ok || !type.includes('audio')) return null
    const blob = await response.blob()
    if (blob.size <= 16) return null
    return URL.createObjectURL(blob)
  } catch {
    return null
  }
}

export default function Allay() {
  const pathname = usePathname()
  const [homeSignedIn, setHomeSignedIn] = useState(false)
  useEffect(() => {
    if (isQuietAllayPath(pathname)) return
    void loadVoiceMode()
  }, [pathname])
  useEffect(() => {
    if (!isHomePath(pathname)) return
    let cancelled = false
    createClient().auth.getUser().then(({ data }) => {
      if (!cancelled) setHomeSignedIn(Boolean(data.user))
    }).catch(() => {
      if (!cancelled) setHomeSignedIn(false)
    })
    return () => {
      cancelled = true
    }
  }, [pathname])
  const demoPage = isDemoAllayPath(pathname)
  const signedOut = demoPage || (isPublicPath(pathname) && pathname !== '/api/health') || (isHomePath(pathname) && !homeSignedIn)
  const context = demoPage
    ? pageContext(pathname)
    : signedOut
      ? { view: 'signed-out', title: 'ALLAYABODE', summary: 'General app help for a signed-out visitor.' }
      : pageContext(pathname)
  return (
    <AllayProvider
      contextKey={pathname}
      greeting="I'm Allay. Ask about this ALLAYABODE dashboard."
      voiceSettings={() => ({ voice: SPEECH_VOICE, language: 'English', region: 'United States' })}
      screenContext={() => ({ view: context.view, title: `${context.title}. ${context.summary}`.slice(0, 80) })}
      onAsk={async (message, history) => {
        try {
          const response = await fetch(demoPage ? '/api/demo/help' : '/api/allay/help', {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({
              view: context.view,
              title: context.title,
              summary: context.summary,
              history: signedOut ? [] : history,
              message,
            }),
          })
          const data = (await response.json()) as { reply?: string; message?: string }
          const reply = data.reply?.trim() || data.message?.trim() || ''
          if (reply) return reply
        } catch (error) {
          console.warn('[Allay speech] help request failed', error)
        }
        return demoAllayHelpReply({ title: context.title, message, signedIn: !signedOut })
      }}
      synthesize={demoPage ? synthesizeDemoSpeech : synthesizeAllaySpeech}
    />
  )
}
