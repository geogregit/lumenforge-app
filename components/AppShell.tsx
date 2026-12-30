'use client'
import { createClient } from '@/lib/supabase'
import { useEffect, useState } from 'react'
import { useRouter, usePathname } from 'next/navigation'
import Link from 'next/link'
import BrandMark from '@/components/BrandMark'
import NavIcon from '@/components/NavIcon'
import FirstRun, { useOnboarding } from '@/components/FirstRun'
import SessionTimeout from '@/components/SessionTimeout'
import { WorkspaceProvider, useWorkspace } from '@/components/WorkspaceProvider'
import { isHomePath, isPublicPath } from '@/lib/public-routes'

export default function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  if (isPublicPath(pathname)) return <>{children}</>
  if (isHomePath(pathname)) return <HomeShell>{children}</HomeShell>
  return <SignedInApp>{children}</SignedInApp>
}

function SignedInApp({ children }: { children: React.ReactNode }) {
  return (
    <WorkspaceProvider>
      <FirstRun>
        <SignedInShell>{children}</SignedInShell>
      </FirstRun>
    </WorkspaceProvider>
  )
}

function HomeShell({ children }: { children: React.ReactNode }) {
  const [signedIn, setSignedIn] = useState(false)
  const supabase = createClient()

  useEffect(() => {
    let cancelled = false
    supabase.auth.getUser().then(({ data }) => {
      if (!cancelled) setSignedIn(Boolean(data.user))
    }).catch(() => {
      if (!cancelled) setSignedIn(false)
    })
    return () => {
      cancelled = true
    }
  }, [supabase])

  if (!signedIn) return <>{children}</>
  return <SignedInApp>{children}</SignedInApp>
}

function SignedInShell({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false)
  const router = useRouter()
  const { workspace } = useWorkspace()
  const { tourTarget } = useOnboarding()
  const supabase = createClient()
  const modules = new Set(workspace?.modules || [])
  const admin = workspace?.role === 'admin'

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      if (!data.user) router.push('/login')
    })
    if (window.innerWidth >= 768) setOpen(true)
  }, [router, supabase])

  async function handleLogout() {
    await supabase.auth.signOut()
    router.push('/login')
  }

  return (
    <>
      <SessionTimeout />
      <div className="flex h-screen overflow-hidden">
        <aside data-tour="sidebar" className={`flex h-full flex-col border-r border-[rgba(56,189,248,0.28)] bg-[rgba(8,18,34,0.92)] text-ink fixed md:relative z-40 transition-all duration-200 ${open ? 'w-64' : 'w-14'} ${tourTarget === 'sidebar' ? 'z-[60] ring-2 ring-inset ring-cyan-300' : ''}`}>
          <div className={`flex shrink-0 items-center border-b border-[rgba(56,189,248,0.28)] ${open ? 'justify-between px-3 py-4' : 'flex-col gap-3 px-1 py-3'}`}>
            <div className="flex min-w-0 items-center gap-2">
              <BrandMark compact={!open} />
            </div>
            <button onClick={() => setOpen(!open)} className="rounded p-1 hover:bg-[rgba(34,211,238,0.14)]" aria-label={open ? 'Collapse menu' : 'Expand menu'}>
              <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>
          </div>
          <nav className="flex-1 overflow-y-auto py-2">
            <NavLink href="/" open={open} icon="home" label="Dashboard" onNavigate={() => window.innerWidth < 768 && setOpen(false)} />
            {modules.has('booking') && <NavLink href="/book" open={open} icon="calendar" label="Schedule Appointment" onNavigate={() => window.innerWidth < 768 && setOpen(false)} />}
            {modules.has('clients') && <NavLink href="/clients" open={open} icon="users" label="Clients" tour="clients" highlighted={tourTarget === 'clients' || tourTarget === 'add' || tourTarget === 'profile'} onNavigate={() => window.innerWidth < 768 && setOpen(false)} />}
            {modules.has('routes') && <NavLink href="/routes" open={open} icon="map" label="Routes" onNavigate={() => window.innerWidth < 768 && setOpen(false)} />}
            {modules.has('notifications') && <NavLink href="/notifications" open={open} icon="bell" label="Notifications" onNavigate={() => window.innerWidth < 768 && setOpen(false)} />}
            {admin && <NavLink href="/apps" open={open} icon="spark" label="Edit apps" onNavigate={() => window.innerWidth < 768 && setOpen(false)} />}
            {admin && <NavLink href="/branding" open={open} icon="palette" label="Branding" onNavigate={() => window.innerWidth < 768 && setOpen(false)} />}
            <NavLink href="/help" open={open} icon="help" label="Help" onNavigate={() => window.innerWidth < 768 && setOpen(false)} />
            <NavLink href="/settings" open={open} icon="settings" label="Settings" onNavigate={() => window.innerWidth < 768 && setOpen(false)} />
          </nav>
          <button onClick={handleLogout} className="flex shrink-0 items-center gap-3 border-t border-[rgba(56,189,248,0.28)] px-3 py-3 hover:bg-[rgba(34,211,238,0.14)]">
            <span className="flex w-6 justify-center"><NavIcon name="door" /></span>{open && <span className="text-sm">Logout</span>}
          </button>
        </aside>
        <div className="flex min-w-0 flex-1 flex-col">
          <header className="flex min-h-14 shrink-0 items-center gap-2 border-b border-[rgba(56,189,248,0.28)] bg-[rgba(8,18,34,0.72)] px-4 pr-24 md:pr-36">
            <BrandMark />
          </header>
          <main className="min-w-0 flex-1 overflow-y-auto pl-14 md:pl-0">{children}</main>
        </div>
      </div>
    </>
  )
}

function NavLink({ href, open, icon, label, onNavigate, tour, highlighted }: { href: string; open: boolean; icon: string; label: string; onNavigate: () => void; tour?: string; highlighted?: boolean }) {
  return (
    <Link href={href} data-tour={tour} className={`flex items-center gap-3 px-3 py-2 hover:bg-[rgba(34,211,238,0.14)] ${highlighted ? 'bg-[rgba(34,211,238,0.18)] ring-2 ring-inset ring-cyan-300/80' : ''}`} onClick={onNavigate}>
      <span className="flex w-6 justify-center"><NavIcon name={icon} /></span>{open && <span className="text-sm">{label}</span>}
    </Link>
  )
}
