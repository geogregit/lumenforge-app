import type { Metadata } from 'next'
import GuestDemo from '@/components/GuestDemo'

export const metadata: Metadata = {
  title: 'Guest demo | ALLAYABODE',
  description: 'Browse a sample business dashboard with no sign-in.',
  robots: { index: true, follow: true },
}

export default function GuestDemoPage() {
  return <GuestDemo />
}
