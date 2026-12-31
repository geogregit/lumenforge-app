import type { Metadata } from 'next'
import Link from 'next/link'
import { LegalPage, LegalSection } from '@/components/LegalPage'
import { business } from '@/config/business'
import { SMS_FREQUENCY, SMS_OPT_OUT_HELP, SMS_PROGRAM_DESCRIPTION, SMS_RATES } from '@/lib/sms-program'

export const metadata: Metadata = {
  title: `Terms and Conditions | ${business.legalName}`,
  description: `Terms and Conditions for ${business.legalName}, including SMS messaging terms for appointment confirmation texts.`,
}

const toc = [
  { id: 'scheduling-platform', title: 'The scheduling platform' },
  { id: 'scheduling-and-client-communication', title: 'Scheduling and client communication' },
  { id: 'sms-messaging-terms', title: 'SMS Messaging Terms' },
  { id: 'contact', title: 'Contact' },
]

export default function TermsPage() {
  return (
    <LegalPage
      title="Terms and Conditions"
      description="Terms for using the scheduling platform operated by Allay Abode LLC, including appointment confirmation text messages."
      updated="December 17, 2026."
      toc={toc}
    >
      <LegalSection id="scheduling-platform" number={1} title="The scheduling platform">
        <p>
          These terms govern use of the scheduling platform operated by {business.legalName} at {business.siteUrl.replace('https://', '')}. Businesses use the platform to schedule visits with their clients and to send communications about those visits. By accessing or using the platform, you agree to these terms.
        </p>
        <p>Last updated December 17, 2026.</p>
      </LegalSection>

      <LegalSection id="scheduling-and-client-communication" number={2} title="Scheduling and client communication">
        <p>
          The platform stores client and appointment information so a business can book a visit and confirm it. People who sign in are responsible for the accuracy of the client details they enter, including the mobile number used for a confirmation text. The platform is for scheduling and for messages about a scheduled visit. It is not for marketing or promotional text campaigns.
        </p>
      </LegalSection>

      <LegalSection id="sms-messaging-terms" number={3} title="SMS Messaging Terms">
        <p>
          <span className="font-medium text-ink">Program. </span>
          {SMS_PROGRAM_DESCRIPTION}
        </p>
        <p>
          <span className="font-medium text-ink">Message frequency. </span>
          {SMS_FREQUENCY}
        </p>
        <p className="font-medium text-ink">{SMS_RATES}</p>
        <p className="font-medium text-ink">{SMS_OPT_OUT_HELP}</p>
        <p>
          Opting out stops later appointment confirmation texts to that number. It does not cancel the visit itself; the client should contact the service provider to change or cancel an appointment.
        </p>
        <p>
          How a client opts in is described on the{' '}
          <Link href="/sms-consent" className="underline decoration-[rgba(56,189,248,0.28)] underline-offset-4 hover:text-ink">SMS Opt-In & Consent</Link>
          {' '}page. How mobile numbers and consent are handled is described in the{' '}
          <Link href="/privacy" className="underline decoration-[rgba(56,189,248,0.28)] underline-offset-4 hover:text-ink">Privacy Policy</Link>.
        </p>
      </LegalSection>

      <LegalSection id="contact" number={4} title="Contact">
        <p>
          Questions about these terms can be sent to{' '}
          <a href={`mailto:${business.contactEmail}`} className="underline decoration-[rgba(56,189,248,0.28)] underline-offset-4 hover:text-ink">{business.contactEmail}</a>.
        </p>
      </LegalSection>
    </LegalPage>
  )
}
