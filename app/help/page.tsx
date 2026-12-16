'use client'

import Link from 'next/link'
import { useOnboarding } from '@/components/FirstRun'
import { business } from '@/config/business'
import { Button, Card, Page, PageHeader, buttonClass } from '@/components/ui'

export default function Help() {
  const { replayTour, openGuide } = useOnboarding()
  return (
    <Page width="max-w-3xl">
      <PageHeader
        eyebrow={business.name}
        title="Help"
        description="A short tour of the sidebar, and a guide for clients, documents, and messages."
      />
      <div className="mt-8 grid gap-4">
        <Card>
          <h2 className="font-serif text-xl text-ink">First-time tour</h2>
          <p className="mt-2 text-sm text-stone-600">Four short steps: the sidebar, Clients, adding someone, and a client profile. You can skip it at any step.</p>
          <Button type="button" className="mt-4" onClick={replayTour}>Replay the tour</Button>
        </Card>
        <Card>
          <h2 className="font-serif text-xl text-ink">Get-started guide</h2>
          <p className="mt-2 text-sm text-stone-600">Add clients one at a time or from a list, choose where files live, and connect Outlook if you want email to come from your mailbox.</p>
          <Button type="button" className="mt-4" variant="secondary" onClick={openGuide}>Open the guide</Button>
        </Card>
        <Card>
          <h2 className="font-serif text-xl text-ink">Where to go</h2>
          <div className="mt-3 flex flex-wrap gap-2">
            <Link href="/clients" className={buttonClass('secondary')}>Clients</Link>
            <Link href="/clients/add" className={buttonClass('secondary')}>Add a client</Link>
            <Link href="/clients/import" className={buttonClass('secondary')}>Import a list</Link>
            <Link href="/settings" className={buttonClass('secondary')}>Settings</Link>
          </div>
        </Card>
      </div>
    </Page>
  )
}
