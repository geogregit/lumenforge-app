import Link from 'next/link'
import type { ReactNode } from 'react'
import { business } from '@/config/business'

export function LegalPage({
  title,
  description,
  children,
}: {
  title: string
  description: string
  children: ReactNode
}) {
  return (
    <div className="min-h-screen bg-canvas">
      <article className="mx-auto max-w-3xl px-4 py-6 sm:px-8 sm:py-10">
        <header className="allay-header-safe max-w-2xl">
          <p className="mb-3 flex items-center gap-2 text-sm font-semibold tracking-[0.14em] text-ink">
            <img src={business.logo.mark} alt="" width={26} height={26} className="h-[26px] w-[26px] object-contain" />
            {business.name}
          </p>
          <p className="text-sm font-medium tracking-wide text-brand">{business.legalName}</p>
          <h1 className="mt-1 font-sans text-3xl font-semibold tracking-tight text-ink sm:text-4xl">{title}</h1>
          <p className="mt-2 text-base text-[#8ba7c7]">{description}</p>
          <p className="mt-3 text-sm text-[#8ba7c7]">
            <a href={business.siteUrl} className="underline decoration-[rgba(56,189,248,0.28)] underline-offset-4 hover:text-ink">{business.siteUrl.replace('https://', '')}</a>
            <span className="px-2 text-[#8ba7c7]" aria-hidden="true">·</span>
            <a href={`mailto:${business.contactEmail}`} className="underline decoration-[rgba(56,189,248,0.28)] underline-offset-4 hover:text-ink">{business.contactEmail}</a>
          </p>
        </header>
        <div className="mt-8 space-y-4">{children}</div>
        <footer className="mt-10 border-t border-[rgba(56,189,248,0.28)] pt-4 text-sm text-[#8ba7c7]">
          <nav className="flex flex-wrap gap-x-4 gap-y-2" aria-label="Policies">
            <Link href="/privacy" className="underline decoration-[rgba(56,189,248,0.28)] underline-offset-4 hover:text-ink">Privacy Policy</Link>
            <Link href="/terms" className="underline decoration-[rgba(56,189,248,0.28)] underline-offset-4 hover:text-ink">Terms</Link>
            <Link href="/sms-consent" className="underline decoration-[rgba(56,189,248,0.28)] underline-offset-4 hover:text-ink">SMS Opt-In & Consent</Link>
          </nav>
        </footer>
      </article>
    </div>
  )
}

export function LegalSection({
  id,
  title,
  children,
  prominent = false,
}: {
  id?: string
  title: string
  children: ReactNode
  prominent?: boolean
}) {
  const headingId = id ? `${id}-heading` : undefined
  return (
    <section
      id={id}
      aria-labelledby={headingId}
      className={
        prominent
          ? 'rounded-2xl border-2 border-brand bg-[rgba(8,18,34,0.82)] p-5 shadow-sm'
          : 'rounded-2xl border border-[rgba(56,189,248,0.28)] bg-[rgba(8,18,34,0.82)] p-5 shadow-sm'
      }
    >
      <h2 id={headingId} className={prominent ? 'font-sans text-2xl font-semibold text-brand' : 'font-sans text-xl text-ink'}>
        {title}
      </h2>
      <div className={`mt-3 space-y-3 text-base leading-relaxed ${prominent ? 'text-ink' : 'text-[#8ba7c7]'}`}>
        {children}
      </div>
    </section>
  )
}
