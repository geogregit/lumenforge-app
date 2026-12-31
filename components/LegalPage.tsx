import Link from 'next/link'
import type { ReactNode } from 'react'
import PublicFooter from '@/components/PublicFooter'
import { business } from '@/config/business'

export type LegalTocItem = {
  id: string
  title: string
}

export function LegalPage({
  title,
  description,
  updated,
  toc,
  children,
}: {
  title: string
  description: string
  updated: string
  toc: LegalTocItem[]
  children: ReactNode
}) {
  return (
    <div className="flex min-h-screen flex-col bg-canvas">
      <article className="mx-auto w-full max-w-[70ch] flex-1 px-4 py-8 sm:px-6 sm:py-12">
        <header className="allay-header-safe">
          <p className="mb-4 flex items-center gap-2 text-sm font-semibold tracking-[0.14em] text-ink">
            <img src={business.logo.mark} alt="" width={26} height={26} className="h-[26px] w-[26px] object-contain" />
            <Link href="/" className="hover:text-ink">{business.name}</Link>
          </p>
          <p className="text-sm font-medium tracking-wide text-brand">{business.legalName}</p>
          <h1 className="mt-2 font-sans text-3xl font-semibold tracking-tight text-ink sm:text-4xl">{title}</h1>
          <p className="mt-2 text-sm text-[#8ba7c7]">Last updated {updated}</p>
          <p className="mt-3 text-base leading-relaxed text-[#8ba7c7]">{description}</p>
        </header>

        <nav className="mt-8 border-y border-[rgba(56,189,248,0.28)] py-4" aria-label="Table of contents">
          <p className="text-sm font-medium text-ink">Contents</p>
          <ol className="mt-2 list-decimal space-y-1 pl-5 text-sm text-[#8ba7c7]">
            {toc.map((item) => (
              <li key={item.id}>
                <a href={`#${item.id}`} className="underline decoration-[rgba(56,189,248,0.28)] underline-offset-4 hover:text-ink">
                  {item.title}
                </a>
              </li>
            ))}
          </ol>
        </nav>

        <div className="mt-8 space-y-10">{children}</div>
      </article>
      <PublicFooter />
    </div>
  )
}

export function LegalSection({
  id,
  number,
  title,
  children,
}: {
  id: string
  number: number
  title: string
  children: ReactNode
}) {
  const headingId = `${id}-heading`
  return (
    <section id={id} aria-labelledby={headingId}>
      <h2 id={headingId} className="font-sans text-xl font-semibold tracking-tight text-ink">
        {number}. {title}
      </h2>
      <div className="mt-3 space-y-3 text-base leading-relaxed text-[#c5d7ea]">
        {children}
      </div>
    </section>
  )
}
