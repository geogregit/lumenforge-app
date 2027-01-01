import type { Metadata } from 'next'
import StoreAppearance from '@/components/StoreAppearance'

export const metadata: Metadata = {
  title: 'Appearance | ALLAYABODE AI App Store',
  robots: { index: true, follow: true },
}

export default function AppStoreAppearancePage() {
  return <StoreAppearance />
}
