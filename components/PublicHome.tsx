import Link from 'next/link'
import PublicFooter from '@/components/PublicFooter'
import { business } from '@/config/business'

export default function PublicHome() {
  return (
    <div className="flex min-h-screen flex-col bg-canvas">
      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col px-4 py-10 sm:px-8 sm:py-16">
        <header className="allay-header-safe max-w-2xl">
          <p className="mb-4 flex items-center gap-2 text-sm font-semibold tracking-[0.14em] text-ink">
            <img src={business.logo.mark} alt="" width={26} height={26} className="h-[26px] w-[26px] object-contain" />
            {business.name}
          </p>
          <p className="text-sm font-medium tracking-wide text-brand">{business.legalName}</p>
          <h1 className="mt-2 font-sans text-3xl font-semibold tracking-tight text-ink sm:text-5xl">
            Scheduling visits and appointment confirmations
          </h1>
          <p className="mt-4 max-w-xl text-base leading-relaxed text-[#8ba7c7]">
            {business.legalName} operates the scheduling platform at {business.siteUrl.replace('https://', '')}.
            Businesses use the platform to schedule visits with their clients and to send communications about those visits.
          </p>
          <p className="mt-6 flex flex-wrap items-center gap-4">
            <Link
              href="/login"
              className="inline-flex items-center justify-center rounded-lg bg-brand px-5 py-2.5 text-sm font-medium text-brand-foreground hover:opacity-90"
            >
              Sign in
            </Link>
            <Link href="/apps" className="text-sm text-ink underline decoration-[rgba(56,189,248,0.28)] underline-offset-4 hover:text-ink">
              App Store
            </Link>
          </p>
        </header>

        <section className="mt-10 max-w-xl text-sm leading-relaxed text-[#8ba7c7]" aria-label="Phone and text messages">
          <p>
            <a href={`tel:${business.contactPhoneTel}`} className="text-ink underline decoration-[rgba(56,189,248,0.28)] underline-offset-4 hover:text-ink">
              {business.contactPhone}
            </a>
          </p>
          <p className="mt-2">
            Text messages are opt-in. Msg & data rates may apply. Reply STOP to opt out, HELP for help. See{' '}
            <Link href="/sms-consent" className="underline decoration-[rgba(56,189,248,0.28)] underline-offset-4 hover:text-ink">SMS Terms</Link>.
          </p>
        </section>
      </main>
      <PublicFooter />
    </div>
  )
}
