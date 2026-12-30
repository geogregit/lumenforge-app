import type { Metadata } from 'next'
import { connection } from 'next/server'
import { SignedInApp } from '@/components/AppShell'
import PublicHome from '@/components/PublicHome'
import QuickLinks from '@/components/QuickLinks'
import { business } from '@/config/business'
import { currentUser } from '@/lib/access'

export const instant = false

export const metadata: Metadata = {
  title: `${business.legalName} | Scheduling and appointment confirmations`,
  description: `${business.legalName} operates the scheduling platform at www.allayabode.com. Businesses use it to schedule visits with their clients and to send appointment confirmation texts. Contact ${business.contactEmail} or ${business.contactPhone}.`,
  robots: {
    index: true,
    follow: true,
  },
}

export default async function HomePage() {
  await connection()
  let signedIn = false
  try {
    const { user } = await currentUser()
    signedIn = Boolean(user)
  } catch {
    // Sign-in may be unreachable. The public homepage still has to render.
  }
  if (signedIn) {
    return (
      <SignedInApp>
        <QuickLinks />
      </SignedInApp>
    )
  }
  return <PublicHome />
}
