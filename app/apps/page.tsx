import type { Metadata } from 'next'
import AppStore from '@/components/AppStore'
import { APP_STORE_TITLE, STORE_COUNT_LINE } from '@/lib/app-store'

export const metadata: Metadata = {
  title: APP_STORE_TITLE,
  description: `${STORE_COUNT_LINE}. Browse the public ALLAYABODE AI App Store.`,
  robots: {
    index: true,
    follow: true,
  },
}

export default function AppStorePage() {
  return <AppStore />
}
