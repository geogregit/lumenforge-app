'use client'

import { business } from '@/config/business'

type BrandMarkProps = {
  compact?: boolean
  prominent?: boolean
  surface?: 'dark' | 'light'
  src?: string | null
}

export default function BrandMark({ compact = false, prominent = false }: BrandMarkProps) {
  const mark = business.logo.mark
  const size = prominent ? 56 : compact ? 24 : 26
  const nameClass = prominent
    ? 'font-sans text-2xl font-semibold tracking-[0.16em] text-ink'
    : 'truncate font-sans text-sm font-semibold tracking-[0.14em] text-ink'

  const wordmark = prominent ? (
    <h1 className={nameClass}>{business.name}</h1>
  ) : (
    <span className={nameClass}>{business.name}</span>
  )

  if (compact) {
    return (
      <img src={mark} alt={business.logo.alt} width={size} height={size} className="h-6 w-6 object-contain" />
    )
  }

  return (
    <span className={prominent ? 'flex flex-col items-center gap-3' : 'flex min-w-0 items-center gap-2'}>
      <img
        src={mark}
        alt=""
        width={size}
        height={size}
        className={prominent ? 'h-14 w-14 object-contain' : 'h-[26px] w-[26px] object-contain'}
      />
      {wordmark}
    </span>
  )
}
