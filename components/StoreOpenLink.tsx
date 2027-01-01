'use client'

import Link from 'next/link'
import type { ReactNode } from 'react'
import type { StoreApp } from '@/lib/app-store'
import { rememberRecent } from '@/lib/store-prefs'

export default function StoreOpenLink({ app, className, children }: { app: StoreApp; className?: string; children: ReactNode }) {
  const onOpen = () => rememberRecent(app.slug)
  if (app.href.startsWith('/')) {
    return (
      <Link href={app.href} className={className} onClick={onOpen}>
        {children}
      </Link>
    )
  }
  return (
    <a href={app.href} target="_blank" rel="noopener" className={className} onClick={onOpen}>
      {children}
    </a>
  )
}
