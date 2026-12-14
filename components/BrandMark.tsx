'use client'

import { useState } from 'react'
import { business } from '@/config/business'

type BrandMarkProps = {
  /** Collapsed navigation shows the short monogram instead of the full name. */
  compact?: boolean
  /** Larger wordmark used on the sign-in page, rendered as the page heading. */
  prominent?: boolean
}

export default function BrandMark({ compact = false, prominent = false }: BrandMarkProps) {
  const [failed, setFailed] = useState(false)
  const showImage = Boolean(business.logo.src) && !failed
  const nameClass = prominent
    ? 'font-serif text-2xl font-semibold tracking-[0.16em] text-brand'
    : 'font-serif text-sm font-semibold tracking-[0.14em] text-brand-foreground'

  if (compact) {
    return (
      <span className="flex h-8 w-8 items-center justify-center rounded-md bg-white/15 font-serif text-xs font-semibold tracking-wide text-brand-foreground" aria-label={business.name}>
        {business.shortName}
      </span>
    )
  }

  const name = prominent ? (
    <h1 className={nameClass}>{business.name}</h1>
  ) : (
    <span className={nameClass}>{business.name}</span>
  )

  if (!showImage) return name

  return (
    <span className={`flex items-center gap-2 ${prominent ? 'flex-col' : ''}`}>
      <img
        src={business.logo.src}
        alt=""
        className={prominent ? 'h-14 w-auto object-contain' : 'h-6 w-auto object-contain'}
        onError={() => setFailed(true)}
      />
      {name}
    </span>
  )
}
