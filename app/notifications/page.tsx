'use client'
import Link from 'next/link'
import { EmptyState, Page, PageHeader, buttonClass } from '@/components/ui'

export default function Notifications() {
  return (
    <Page width="max-w-2xl">
      <PageHeader title="Notifications" description="Updates for this business will show up here." />
      <div className="mt-8">
        <EmptyState action={<Link href="/clients" className={buttonClass()}>Go to clients</Link>}>
          No notifications yet. Check on a client when you are ready.
        </EmptyState>
      </div>
    </Page>
  )
}
