import type { Metadata } from 'next'
import Link from 'next/link'
import { LegalPage, LegalSection } from '@/components/LegalPage'
import { business } from '@/config/business'
import { SMS_PRIVACY_STATEMENT } from '@/lib/sms-program'

export const metadata: Metadata = {
  title: `Privacy Policy | ${business.legalName}`,
  description: `Privacy Policy for ${business.legalName}, including how appointment scheduling, client communication, and SMS consent are handled.`,
}

const toc = [
  { id: 'who-this-policy-covers', title: 'Who this policy covers' },
  { id: 'information-collected', title: 'Information collected for scheduling and client communication' },
  { id: 'sms-privacy', title: 'SMS Privacy' },
  { id: 'other-sharing', title: 'Other sharing' },
  { id: 'contact', title: 'Contact' },
]

export default function PrivacyPolicyPage() {
  return (
    <LegalPage
      title="Privacy Policy"
      description="How Allay Abode LLC collects and uses information for appointment scheduling and client communication."
      updated="December 17, 2026."
      toc={toc}
    >
      <LegalSection id="who-this-policy-covers" number={1} title="Who this policy covers">
        <p>
          {business.legalName} operates the scheduling platform at {business.siteUrl.replace('https://', '')}. This policy applies to information collected when a business uses that platform to schedule visits and communicate with its clients, and when a client provides contact details so the business can confirm a visit.
        </p>
        <p>Last updated December 17, 2026.</p>
      </LegalSection>

      <LegalSection id="information-collected" number={2} title="Information collected for scheduling and client communication">
        <p>For appointment scheduling and client communication, the platform collects:</p>
        <ul className="list-disc space-y-2 pl-5">
          <li>The client’s name, email address, and mobile phone number, as provided to the service provider.</li>
          <li>Appointment details, including the visit date, time, and the business the visit is with.</li>
          <li>SMS opt-in and consent records: that the client agreed to receive appointment confirmation texts, and the number those texts may be sent to.</li>
          <li>Records of appointment confirmation messages sent about a scheduled visit.</li>
          <li>Account details for people who sign in to the platform, such as name and email address, used to operate the business’s scheduling tools.</li>
        </ul>
        <p>
          We use this information to schedule visits, send the client the confirmation they agreed to, and let the service provider keep a record of the appointment and the message.
        </p>
      </LegalSection>

      <LegalSection id="sms-privacy" number={3} title="SMS Privacy">
        <p className="text-lg font-medium text-ink">{SMS_PRIVACY_STATEMENT}</p>
        <p>
          A mobile phone number collected for appointment confirmations is used to send those transactional texts. It is not used for marketing or promotional messages. SMS opt-in data and consent are kept for that same purpose: to know that the client agreed to appointment confirmations, and to honor a later STOP request.
        </p>
        <p>
          We do not share, sell, or rent mobile phone numbers, SMS opt-in data, or consent with third parties or affiliates so that those parties can market or promote their own products or services. A text messaging provider may process the mobile number only to deliver the appointment confirmation the client requested. That delivery is not a sale, rental, or marketing use of the number.
        </p>
      </LegalSection>

      <LegalSection id="other-sharing" number={4} title="Other sharing">
        <p>
          Scheduling and contact details are available to the business the client scheduled with, because that business is the service provider for the visit. Vendors that host the platform or deliver a requested message may process the information needed to do that work. We may also disclose information when the law requires it.
        </p>
        <p>We do not sell personal information.</p>
      </LegalSection>

      <LegalSection id="contact" number={5} title="Contact">
        <p>
          Questions about this policy, or about a mobile number or SMS consent we hold, can be sent to{' '}
          <a href={`mailto:${business.contactEmail}`} className="underline decoration-[rgba(56,189,248,0.28)] underline-offset-4 hover:text-ink">{business.contactEmail}</a>.
        </p>
        <p>
          <Link href="/terms" className="underline decoration-[rgba(56,189,248,0.28)] underline-offset-4 hover:text-ink">Terms</Link>
          {' '}explain use of the scheduling platform and the SMS messaging terms.{' '}
          <Link href="/sms-consent" className="underline decoration-[rgba(56,189,248,0.28)] underline-offset-4 hover:text-ink">SMS Opt-In & Consent</Link>
          {' '}explains how a client agrees to appointment confirmation texts.
        </p>
      </LegalSection>
    </LegalPage>
  )
}
