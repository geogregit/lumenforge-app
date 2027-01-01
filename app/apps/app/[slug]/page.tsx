import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import AppStoreDetail from '@/components/AppStoreDetail'
import { STORE_APPS, storeAppBySlug } from '@/lib/app-store'

export function generateStaticParams() {
  return STORE_APPS.map((app) => ({ slug: app.slug }))
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params
  const app = storeAppBySlug(slug)
  return {
    title: app ? `${app.name} | ALLAYABODE AI App Store` : 'App Store',
    robots: { index: true, follow: true },
  }
}

export default async function AppStoreDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const app = storeAppBySlug(slug)
  if (!app) notFound()
  return <AppStoreDetail app={app} />
}
