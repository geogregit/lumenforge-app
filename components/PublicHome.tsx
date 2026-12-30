import Link from 'next/link'
import { business } from '@/config/business'
import {
  SMS_FREQUENCY,
  SMS_OPT_OUT_HELP,
  SMS_PRIVACY_STATEMENT,
  SMS_PROGRAM_DESCRIPTION,
  SMS_RATES,
} from '@/lib/sms-program'

const policyLink = 'underline decoration-[rgba(56,189,248,0.28)] underline-offset-4 hover:text-ink'
const policyNav = 'flex flex-wrap gap-x-4 gap-y-2'

function PolicyLinks() {
  return (
    <nav className={policyNav} aria-label="Policies">
      <Link href="/privacy" className={policyLink}>Privacy Policy</Link>
      <Link href="/terms" className={policyLink}>Terms</Link>
      <Link href="/sms-consent" className={policyLink}>SMS Opt-In & Consent</Link>
    </nav>
  )
}

export default function PublicHome() {
  return (
    <div className="min-h-screen bg-canvas">
      <article className="mx-auto max-w-3xl px-4 py-6 sm:px-8 sm:py-10">
        <header className="allay-header-safe max-w-2xl">
          <p className="mb-3 flex items-center gap-2 text-sm font-semibold tracking-[0.14em] text-ink">
            <img src={business.logo.mark} alt="" width={26} height={26} className="h-[26px] w-[26px] object-contain" />
            {business.name}
          </p>
          <p className="text-sm font-medium tracking-wide text-brand">{business.legalName}</p>
          <h1 className="mt-1 font-sans text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
            Scheduling and appointment confirmations
          </h1>
          <p className="mt-2 text-base text-[#8ba7c7]">
            {business.legalName} operates the scheduling platform at {business.siteUrl.replace('https://', '')}.
            Businesses use the platform to schedule visits with their clients and to send communications about those visits.
          </p>
          <p className="mt-4">
            <Link
              href="/login"
              className="inline-flex items-center justify-center rounded-lg bg-brand px-4 py-2 text-sm font-medium text-brand-foreground hover:opacity-90"
            >
              Sign in
            </Link>
          </p>
        </header>

        <div className="mt-8 space-y-4">
          <section className="rounded-2xl border border-[rgba(56,189,248,0.28)] bg-[rgba(8,18,34,0.82)] p-5 shadow-sm">
            <h2 className="font-sans text-xl text-ink">What this platform does</h2>
            <div className="mt-3 space-y-3 text-base leading-relaxed text-[#8ba7c7]">
              <p>
                The platform stores client and appointment information so a business can book a visit and confirm it.
                People who sign in use it for scheduling and for messages about a scheduled visit. It is not for marketing or promotional text campaigns.
              </p>
              <p>
                After sign-in, a business sees the work apps it uses, in one place. Scheduling, clients, spreadsheet import, routes, and notifications are optional tools on that workspace.
              </p>
              <p>{business.tagline}</p>
            </div>
          </section>

          <section className="rounded-2xl border border-[rgba(56,189,248,0.28)] bg-[rgba(8,18,34,0.82)] p-5 shadow-sm">
            <h2 className="font-sans text-xl text-ink">Contact</h2>
            <div className="mt-3 space-y-3 text-base leading-relaxed text-[#8ba7c7]">
              <p>
                Email{' '}
                <a href={`mailto:${business.contactEmail}`} className={policyLink}>{business.contactEmail}</a>
                {' '}or call{' '}
                <a href={`tel:${business.contactPhoneTel}`} className={policyLink}>{business.contactPhone}</a>.
              </p>
              <p>
                Questions about a mobile number, SMS consent, the Privacy Policy, or the Terms can be sent to {business.contactEmail}.
              </p>
            </div>
          </section>

          <section id="sms" className="rounded-2xl border-2 border-brand bg-[rgba(8,18,34,0.82)] p-5 shadow-sm" aria-labelledby="sms-heading">
            <h2 id="sms-heading" className="font-sans text-2xl font-semibold text-brand">Appointment confirmation texts</h2>
            <div className="mt-3 space-y-3 text-base leading-relaxed text-ink">
              <p>
                <span className="font-medium">Program. </span>
                {SMS_PROGRAM_DESCRIPTION}
              </p>
              <p>
                A client opts in with verbal or intake consent when providing their mobile number for appointment confirmations.
                That happens while they schedule a visit with their service provider, in person or by phone, or by writing or entering the number on an intake.
                Consent is limited to transactional appointment confirmations. Providing a mobile number for that purpose is not consent to marketing or promotional messages.
              </p>
              <p>{SMS_FREQUENCY}</p>
              <p className="font-medium">{SMS_RATES}</p>
              <p className="font-medium">{SMS_OPT_OUT_HELP}</p>
              <p>
                By providing a mobile number, the client agrees to receive text messages for appointment confirmations only.
                Reply STOP to opt out. Reply HELP for help.
              </p>
              <p>{SMS_PRIVACY_STATEMENT}</p>
              <p className="text-sm text-[#8ba7c7]">
                How a client opts in is described on the SMS Opt-In & Consent page. How mobile numbers and consent are handled is described in the Privacy Policy. Messaging terms are in the Terms.
              </p>
              <PolicyLinks />
            </div>
          </section>
        </div>

        <footer className="mt-10 border-t border-[rgba(56,189,248,0.28)] pt-4 text-sm text-[#8ba7c7]">
          <p className="mb-3">{business.legalName}</p>
          <PolicyLinks />
        </footer>
      </article>
    </div>
  )
}
