import type { Metadata } from 'next'
import AppStore from '@/components/AppStore'
import { APP_STORE_TITLE } from '@/lib/app-store'

export const metadata: Metadata = {
  title: APP_STORE_TITLE,
  description: 'Nine free apps from Allay Abode LLC. Browse the public ALLAYABODE AI App Store.',
  robots: {
    index: true,
    follow: true,
  },
}

export default function AppStorePage() {
  return <AppStore />
}
