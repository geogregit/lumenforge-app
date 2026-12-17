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
        <header className="max-w-2xl">
          <p className="text-sm font-medium tracking-wide text-brand">{business.legalName}</p>
          <h1 className="mt-1 font-serif text-3xl font-semibold tracking-tight text-ink sm:text-4xl">{title}</h1>
          <p className="mt-2 text-base text-stone-600">{description}</p>
          <p className="mt-3 text-sm text-stone-600">
            <a href={business.siteUrl} className="underline decoration-stone-300 underline-offset-4 hover:text-ink">{business.siteUrl.replace('https://', '')}</a>
            <span className="px-2 text-stone-400" aria-hidden="true">·</span>
            <a href={`mailto:${business.contactEmail}`} className="underline decoration-stone-300 underline-offset-4 hover:text-ink">{business.contactEmail}</a>
          </p>
        </header>
        <div className="mt-8 space-y-4">{children}</div>
        <footer className="mt-10 border-t border-stone-200 pt-4 text-sm text-stone-600">
          <nav className="flex flex-wrap gap-x-4 gap-y-2" aria-label="Policies">
            <Link href="/privacy" className="underline decoration-stone-300 underline-offset-4 hover:text-ink">Privacy Policy</Link>
            <Link href="/terms" className="underline decoration-stone-300 underline-offset-4 hover:text-ink">Terms</Link>
            <Link href="/sms-consent" className="underline decoration-stone-300 underline-offset-4 hover:text-ink">SMS Opt-In & Consent</Link>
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
          ? 'rounded-2xl border-2 border-brand bg-white p-5 shadow-sm'
          : 'rounded-2xl border border-stone-200 bg-white p-5 shadow-sm'
      }
    >
      <h2 id={headingId} className={prominent ? 'font-serif text-2xl font-semibold text-brand' : 'font-serif text-xl text-ink'}>
        {title}
      </h2>
      <div className={`mt-3 space-y-3 text-base leading-relaxed ${prominent ? 'text-ink' : 'text-stone-700'}`}>
        {children}
      </div>
    </section>
  )
}
