'use client'

import { useState } from 'react'
import { business } from '@/config/business'

type BrandMarkProps = {
  /** Collapsed navigation shows only the mark. */
  compact?: boolean
  /** Sign-in heading: larger mark, and the business name is the page title. */
  prominent?: boolean
  /** Dark surfaces use the light mark. Light surfaces use the dark mark. */
  surface?: 'dark' | 'light'
  /** Optional logo from the current business. Falls back to the shared config, then the name. */
  src?: string | null
}

export default function BrandMark({ compact = false, prominent = false, surface = 'dark', src: srcOverride }: BrandMarkProps) {
  const [failed, setFailed] = useState(false)
  const src = srcOverride || (surface === 'light' ? business.logo.onLight : business.logo.onDark)
  const showImage = Boolean(src) && !failed
  const nameClass = prominent
    ? 'font-serif text-2xl font-semibold tracking-[0.16em] text-brand'
    : 'font-serif text-sm font-semibold tracking-[0.14em] text-brand-foreground'

  const wordmark = prominent ? (
    <h1 className={nameClass}>{business.name}</h1>
  ) : (
    <span className={nameClass}>{business.name}</span>
  )

  if (compact) {
    if (!showImage) {
      return (
        <span className="flex h-8 w-8 items-center justify-center rounded-md bg-white/15 font-serif text-xs font-semibold tracking-wide text-brand-foreground" aria-label={business.name}>
          {business.shortName}
        </span>
      )
    }
    return (
      <img src={src} alt={business.logo.alt} className="h-8 w-8 object-contain" onError={() => setFailed(true)} />
    )
  }

  if (!showImage) return wordmark

  return (
    <span className={prominent ? 'flex flex-col items-center gap-3' : 'flex min-w-0 items-center gap-2.5'}>
      <img
        src={src}
        alt=""
        className={prominent ? 'h-24 w-auto object-contain' : 'h-10 w-auto object-contain'}
        onError={() => setFailed(true)}
      />
      {wordmark}
    </span>
  )
}
