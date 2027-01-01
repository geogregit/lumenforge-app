'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import PublicFooter from '@/components/PublicFooter'
import { readStoreTheme, writeStoreTheme, type StoreTheme } from '@/lib/store-prefs'

export default function StoreAppearance({ backHref = '/apps', framed = true }: { backHref?: string; framed?: boolean }) {
  const [theme, setTheme] = useState<StoreTheme>('bright')

  useEffect(() => {
    setTheme(readStoreTheme())
  }, [])

  function choose(next: StoreTheme) {
    writeStoreTheme(next)
    setTheme(next)
  }

  const body = (
    <>
      <p className="text-sm font-semibold tracking-[0.14em]">Settings</p>
      <h1 className="mt-2 text-3xl font-semibold">Appearance</h1>
      <p className="store-muted mt-3 text-base leading-relaxed">Choose the App Store look. This stays on this device.</p>
      <div className="mt-6 grid gap-3" role="radiogroup" aria-label="App Store theme">
        <button
          type="button"
          role="radio"
          aria-checked={theme === 'bright'}
          className="store-card store-tile flex min-h-16 items-center justify-between px-4 text-left"
          onClick={() => choose('bright')}
        >
          <span>
            <span className="block font-semibold">Bright</span>
            <span className="store-muted text-sm">The new colorful default.</span>
          </span>
          {theme === 'bright' ? <span>Selected</span> : null}
        </button>
        <button
          type="button"
          role="radio"
          aria-checked={theme === 'dark'}
          className="store-card store-tile flex min-h-16 items-center justify-between px-4 text-left"
          onClick={() => choose('dark')}
        >
          <span>
            <span className="block font-semibold">Dark</span>
            <span className="store-muted text-sm">The current dark theme.</span>
          </span>
          {theme === 'dark' ? <span>Selected</span> : null}
        </button>
      </div>
    </>
  )

  if (!framed) return <div className="store-page p-1">{body}</div>

  return (
    <div className="store-page flex min-h-screen flex-col">
      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col px-4 py-8 sm:px-8 sm:py-12">
        <div className="store-topbar allay-header-safe">
          <Link href={backHref} className="inline-flex min-h-11 items-center text-sm font-semibold">Back</Link>
          <span className="store-demo">Guest demo</span>
        </div>
        <div className="mt-4">{body}</div>
      </main>
      <PublicFooter />
    </div>
  )
}
