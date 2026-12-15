'use client'
import { business } from '@/config/business'
import { Card, Page, PageHeader } from '@/components/ui'

export default function Notifications() {
  const notifications = [
    { id: 1, title: 'New version available', message: `${business.name} has been updated with a cleaner dashboard and new features.`, time: 'Just now', type: 'update' },
    { id: 2, title: 'App request approved', message: 'Your request for Slack has been approved and will appear on the dashboard soon.', time: '2 hours ago', type: 'request' },
    { id: 3, title: 'Suggestion received', message: 'Thanks for your feedback! We’re looking into it.', time: '1 day ago', type: 'suggestion' },
  ]

  return (
    <Page width="max-w-2xl">
      <PageHeader title="Notifications" description="Updates and requests for this workspace." />
      <div className="mt-8 space-y-4">
        {notifications.map((item) => (
          <Card key={item.id}>
            <div className="flex items-start justify-between gap-3">
              <h2 className="font-medium text-ink">{item.title}</h2>
              <span className="shrink-0 rounded-full bg-accent/30 px-2 py-0.5 text-xs font-medium text-ink">{item.time}</span>
            </div>
            <p className="mt-1 text-sm text-stone-600">{item.message}</p>
          </Card>
        ))}
      </div>
    </Page>
  )
}
