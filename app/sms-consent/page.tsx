import type { Metadata } from 'next'
import Link from 'next/link'
import { LegalPage, LegalSection } from '@/components/LegalPage'
import { business } from '@/config/business'
import { sampleAppointmentConfirmation } from '@/lib/booking'
import { SMS_FREQUENCY, SMS_OPT_OUT_HELP, SMS_PROGRAM_DESCRIPTION, SMS_RATES } from '@/lib/sms-program'

export const metadata: Metadata = {
  title: `SMS Opt-In & Consent | ${business.legalName}`,
  description: 'How clients opt in to transactional appointment confirmation text messages when they schedule a visit.',
}

const toc = [
  { id: 'how-clients-opt-in', title: 'How clients opt in' },
  { id: 'sms-disclosure', title: 'SMS consent disclosure' },
  { id: 'sample-appointment-confirmation', title: 'Sample appointment confirmation' },
]

export default function SmsConsentPage() {
  const sample = sampleAppointmentConfirmation()

  return (
    <LegalPage
      title="SMS Opt-In & Consent"
      description="How a client agrees to receive transactional appointment confirmation texts when scheduling a visit with their service provider."
      updated="December 17, 2026."
      toc={toc}
    >
      <LegalSection id="how-clients-opt-in" number={1} title="How clients opt in">
        <p>
          <span className="font-medium text-ink">Program. </span>
          {SMS_PROGRAM_DESCRIPTION}
        </p>
        <p>
          A client opts in with verbal or intake consent when providing their mobile number for appointment confirmations. That happens while they schedule a visit with their service provider. Consent is given in one of these ways:
        </p>
        <ul className="list-disc space-y-2 pl-5">
          <li>
            <span className="font-medium text-ink">Verbal consent. </span>
            While scheduling in person or by phone, the client tells the service provider that appointment confirmation texts may be sent to the mobile number they provide.
          </li>
          <li>
            <span className="font-medium text-ink">Intake consent. </span>
            While scheduling, the client writes their mobile number on an intake form, or enters it while booking, and agrees that the number may be used for appointment confirmation texts.
          </li>
        </ul>
        <p>
          The agreement is limited to transactional appointment confirmations for the visit. Providing a mobile number for that purpose is not consent to marketing or promotional messages. The text names the service provider’s business. The platform name is not placed in the message the client receives.
        </p>
      </LegalSection>

      <LegalSection id="sms-disclosure" number={2} title="SMS consent disclosure">
        <p>
          This is the disclosure given with the opt-in, verbally or on the intake, when the client provides a mobile number for appointment confirmations:
        </p>
        <div className="rounded-xl border border-brand/30 bg-[rgba(8,18,34,0.82)] px-4 py-4 text-ink">
          <p>
            By providing your mobile number, you agree to receive text messages for appointment confirmations only. These messages are not marketing or promotional messages. {SMS_FREQUENCY} {SMS_RATES} Reply STOP to opt out. Reply HELP for help.
          </p>
          <p className="mt-3">
            <Link href="/privacy" className="font-medium text-brand underline decoration-brand/40 underline-offset-4">Privacy Policy</Link>
            <span className="px-2 text-[#8ba7c7]" aria-hidden="true">·</span>
            <Link href="/terms" className="font-medium text-brand underline decoration-brand/40 underline-offset-4">Terms</Link>
          </p>
        </div>
        <p>{SMS_OPT_OUT_HELP}</p>
      </LegalSection>

      <LegalSection id="sample-appointment-confirmation" number={3} title="Sample appointment confirmation">
        <p>
          A client who opts in receives a confirmation in this form. The name at the start is the service provider’s business name, followed by the visit date and time, then the STOP and HELP notice.
        </p>
        <figure className="rounded-xl border border-[rgba(56,189,248,0.28)] bg-[rgba(8,18,34,0.82)] px-4 py-4">
          <figcaption className="text-sm font-medium text-ink">Sample text message</figcaption>
          <blockquote className="mt-3 rounded-2xl bg-canvas px-4 py-3 text-base text-ink shadow-sm">{sample}</blockquote>
        </figure>
        <p>
          {SMS_RATES} {SMS_OPT_OUT_HELP} See the{' '}
          <Link href="/privacy" className="underline decoration-[rgba(56,189,248,0.28)] underline-offset-4 hover:text-ink">Privacy Policy</Link>
          {' '}and{' '}
          <Link href="/terms" className="underline decoration-[rgba(56,189,248,0.28)] underline-offset-4 hover:text-ink">Terms</Link>.
        </p>
      </LegalSection>
    </LegalPage>
  )
}
