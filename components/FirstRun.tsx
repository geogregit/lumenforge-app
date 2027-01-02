'use client'

import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import AddAppDialog from '@/components/AddAppDialog'
import AllayGreeting from '@/components/AllayGreeting'
import OutlookConnection from '@/components/OutlookConnection'
import { useWorkspace } from '@/components/WorkspaceProvider'
import { Button, Modal, TextField, buttonClass } from '@/components/ui'
import { cancelGreetingSpeech, resetGreetingSpeechGate } from '@/lib/client/greetingSpeech'
import { clearGreetingSeen, hasSeenGreeting, markGreetingSeen } from '@/lib/allay-tour'

type OnboardingControls = {
  replayTour: () => void
  openGuide: () => void
  tourTarget: string | null
}

const OnboardingContext = createContext<OnboardingControls>({
  replayTour: () => {},
  openGuide: () => {},
  tourTarget: null,
})

export function useOnboarding() {
  return useContext(OnboardingContext)
}

export const TOUR_STEPS = [
  {
    id: 'sidebar',
    title: 'The sidebar',
    body: 'This menu is how you move around. Dashboard, Schedule, Clients, and Settings stay in the same place.',
  },
  {
    id: 'clients',
    title: 'Clients',
    body: 'Clients is the list of people you check on. Open a name when you want their details.',
  },
  {
    id: 'add',
    title: 'Add a client',
    body: 'Add one person at a time, or import a list or a document when you have several to bring in.',
  },
  {
    id: 'profile',
    title: 'A client profile',
    body: 'A profile holds contact details, documents, visit notes, and messages. It asks for your password, then locks again after a few minutes.',
  },
]

type Phase = 'loading' | 'hidden' | 'welcome' | 'tour' | 'offer' | 'guide' | 'setup'

export default function FirstRun({ children }: { children: ReactNode }) {
  const { workspace, isPlatformOwner, name, apps, categories } = useWorkspace()
  const router = useRouter()
  const pathname = usePathname()
  const [phase, setPhase] = useState<Phase>('loading')
  const [greetingOpen, setGreetingOpen] = useState(false)
  const [step, setStep] = useState(0)
  const [guideStep, setGuideStep] = useState(0)
  const [tourCompleted, setTourCompleted] = useState(false)
  const [guideCompleted, setGuideCompleted] = useState(false)
  const [documentChoice, setDocumentChoice] = useState<'app' | 'own' | null>(null)
  const [linkLabel, setLinkLabel] = useState('')
  const [linkUrl, setLinkUrl] = useState('')
  const [linkMessage, setLinkMessage] = useState('')
  const [addingApp, setAddingApp] = useState(false)
  const canAddApp = Boolean(workspace && (workspace.role === 'admin' || isPlatformOwner))

  useEffect(() => {
    if (!workspace?.id) return
    let cancelled = false
    fetch('/api/onboarding')
      .then((response) => response.json())
      .then((data) => {
        if (cancelled) return
        if (!data.ready) {
          setPhase('hidden')
          return
        }
        setDocumentChoice(data.documentChoice === 'app' || data.documentChoice === 'own' ? data.documentChoice : null)
        setLinkLabel(data.quickLinkLabel || '')
        setLinkUrl(data.quickLinkUrl || '')
        setTourCompleted(data.tourStatus === 'completed')
        setGuideCompleted(data.guideStatus === 'completed')
        setPhase('hidden')
      })
      .catch(() => {
        if (!cancelled) setPhase('hidden')
      })
    return () => { cancelled = true }
  }, [workspace?.id])

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      if (pathname !== '/') {
        setGreetingOpen(false)
        return
      }
      let off = false
      try { off = window.localStorage.getItem('allay_disabled_v1') === '1' } catch {}
      setGreetingOpen(!off && !hasSeenGreeting(window.sessionStorage))
    })
    return () => window.cancelAnimationFrame(frame)
  }, [pathname])

  async function save(patch: Record<string, unknown>) {
    if (!workspace?.id) return
    await fetch('/api/onboarding', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ workspaceId: workspace.id, ...patch }),
    })
  }

  function finishTour(status: 'completed' | 'skipped') {
    const next = status === 'completed' || !tourCompleted ? status : 'completed'
    if (next === 'completed') setTourCompleted(true)
    void save({ tourStatus: next })
    markGreetingSeen(window.sessionStorage)
    setGreetingOpen(false)
    let off = false
    try { off = window.localStorage.getItem('allay_disabled_v1') === '1' } catch {}
    setPhase(off ? 'hidden' : 'setup')
  }

  function declineGuide() {
    if (!guideCompleted) void save({ guideStatus: 'skipped' })
    setPhase('hidden')
  }

  function finishGuide() {
    setGuideCompleted(true)
    void save({ guideStatus: 'completed' })
    setPhase('hidden')
  }

  const tourTarget = phase === 'tour' ? TOUR_STEPS[step]?.id ?? null : null
  const controls: OnboardingControls = {
    replayTour: () => {
      clearGreetingSeen(window.sessionStorage)
      resetGreetingSpeechGate()
      setStep(0)
      setGreetingOpen(true)
      if (pathname !== '/') router.push('/')
    },
    openGuide: () => {
      setGuideStep(0)
      setPhase('guide')
    },
    tourTarget,
  }

  return (
    <OnboardingContext.Provider value={controls}>
      {children}
      {greetingOpen && pathname === '/' && (
        <AllayGreeting
          name={name}
          modules={workspace?.modules}
          apps={apps}
          categories={categories}
          onSkip={() => { cancelGreetingSpeech(); finishTour('skipped') }}
          onDone={() => { cancelGreetingSpeech(); finishTour('completed') }}
        />
      )}

      {phase === 'setup' && !greetingOpen ? (
        <div
          role="dialog"
          aria-label="Want help setting up services?"
          data-testid="setup-offer"
          className="fixed inset-x-4 bottom-6 z-[75] mx-auto max-w-md rounded-2xl border border-[rgba(56,189,248,0.28)] bg-[rgba(8,18,34,0.94)] p-5 shadow-xl"
        >
          <p className="font-medium text-ink">Want help setting up services?</p>
          <div className="mt-3 flex flex-wrap justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setPhase('hidden')}>Not now</Button>
            <Button type="button" onClick={() => { setGuideStep(0); setPhase('guide') }}>Yes, show me</Button>
          </div>
        </div>
      ) : null}

      <Modal
        open={phase === 'offer'}
        title="Need help with a get-started guide?"
        description="It walks through adding clients, where to keep documents, and how email and text work."
        onDismiss={declineGuide}
      >
        <div className="flex flex-wrap justify-end gap-2">
          <Button type="button" variant="secondary" onClick={declineGuide}>Not now</Button>
          <Button type="button" onClick={() => { setGuideStep(0); setPhase('guide') }}>Yes, show me</Button>
        </div>
      </Modal>

      <Modal
        open={phase === 'guide'}
        wide
        title={guideStep === 0 ? 'Add clients' : guideStep === 1 ? 'Documents' : 'Email and text'}
        description={
          guideStep === 0
            ? 'Add people one at a time with the form, or bring in a list or a document with import.'
            : guideStep === 1
              ? 'You can store files here, or keep them in a system you already use.'
              : 'Email can send from your own Outlook mailbox. An appointment confirmation can also be texted when texting is set up. Otherwise that text opens the messaging app on your phone.'
        }
        onDismiss={() => {
          if (!guideCompleted) void save({ guideStatus: 'skipped' })
          setPhase('hidden')
        }}
        focusKey={`guide-${guideStep}`}
      >
        {guideStep === 0 && (
          <div className="flex flex-wrap gap-2">
            <button type="button" className={buttonClass()} onClick={() => { setPhase('hidden'); router.push('/clients/add') }}>Add one client</button>
            {workspace?.modules.includes('import') && (
              <button type="button" className={buttonClass('secondary')} onClick={() => { setPhase('hidden'); router.push('/clients/import') }}>Import a list</button>
            )}
          </div>
        )}
        {guideStep === 1 && (
          <div className="space-y-4">
            <div className="flex flex-wrap gap-2">
              <Button type="button" variant={documentChoice === 'app' ? 'primary' : 'secondary'} onClick={() => { setDocumentChoice('app'); void save({ documentChoice: 'app' }) }}>Store files here</Button>
              <Button type="button" variant={documentChoice === 'own' ? 'primary' : 'secondary'} onClick={() => { setDocumentChoice('own'); void save({ documentChoice: 'own' }) }}>Use my own files</Button>
            </div>
            {documentChoice === 'app' && (
              <p className="text-sm text-[#8ba7c7]">Open a client and use Document center to upload. Files stay with that client, and the profile asks for your password before it opens.</p>
            )}
            {documentChoice === 'own' && (
              <div className="space-y-3">
                <p className="text-sm text-[#8ba7c7]">Keep basic client details here, and keep the files in your own system. You can still schedule, write notes, and message from the app.</p>
                <TextField label="Name" value={linkLabel} onChange={(event) => setLinkLabel(event.target.value)} placeholder="Client files" />
                <TextField label="Web address" value={linkUrl} onChange={(event) => setLinkUrl(event.target.value)} placeholder="https://" />
                <div className="flex flex-wrap gap-2">
                  <Button type="button" variant="secondary" onClick={async () => {
                    if (!linkLabel.trim() || !/^https?:\/\//i.test(linkUrl.trim())) {
                      setLinkMessage('Add a name and a web address that starts with https://.')
                      return
                    }
                    await save({ documentChoice: 'own', quickLinkLabel: linkLabel.trim(), quickLinkUrl: linkUrl.trim() })
                    setLinkMessage('Saved. The link is on your dashboard.')
                  }}>Save a quick link</Button>
                  {canAddApp && (
                    <Button type="button" onClick={() => setAddingApp(true)}>Add it as an app</Button>
                  )}
                </div>
                {!canAddApp && <p className="text-sm text-[#8ba7c7]">A quick link is just for you. An admin can also add it as an app for the whole team.</p>}
                {linkMessage && <p className="text-sm text-[#8ba7c7]" role="status">{linkMessage}</p>}
              </div>
            )}
          </div>
        )}
        {guideStep === 2 && <OutlookConnection returnPath="/settings" />}
        <div className="mt-6 flex flex-wrap justify-end gap-2">
          {guideStep > 0 && <Button type="button" variant="ghost" onClick={() => setGuideStep((current) => current - 1)}>Back</Button>}
          {guideStep < 2 ? (
            <Button type="button" onClick={() => setGuideStep((current) => current + 1)}>Next</Button>
          ) : (
            <Button type="button" onClick={finishGuide}>Finish</Button>
          )}
        </div>
      </Modal>
      <AddAppDialog
        open={addingApp}
        initial={{ name: linkLabel || 'Client files', href: linkUrl }}
        onClose={() => setAddingApp(false)}
        onCreated={(app) => {
          void save({ documentChoice: 'own', appId: app.id, quickLinkLabel: app.name, quickLinkUrl: app.href })
          setLinkMessage(`${app.name} was added for this business.`)
          setAddingApp(false)
        }}
      />
    </OnboardingContext.Provider>
  )
}

export function TourPanel({
  step,
  onSkip,
  onBack,
  onNext,
  onDone,
}: {
  step: number
  onSkip: () => void
  onBack: () => void
  onNext: () => void
  onDone: () => void
}) {
  const item = TOUR_STEPS[step]
  return (
    <div className="fixed inset-x-0 bottom-0 z-[70] p-4 md:left-64">
      <div className="mx-auto max-w-lg rounded-2xl border border-[rgba(56,189,248,0.28)] bg-[rgba(8,18,34,0.82)] p-6 shadow-xl">
        <p className="text-sm font-medium text-brand">Step {step + 1} of {TOUR_STEPS.length}</p>
        <h2 className="mt-1 font-sans text-2xl text-ink">{item.title}</h2>
        <p className="mt-2 text-sm text-[#8ba7c7]">{item.body}</p>
        <div className="mt-4 flex flex-wrap justify-end gap-2">
          <Button type="button" variant="secondary" onClick={onSkip}>Skip</Button>
          {step > 0 && <Button type="button" variant="ghost" onClick={onBack}>Back</Button>}
          {step < TOUR_STEPS.length - 1 ? (
            <Button type="button" onClick={onNext}>Next</Button>
          ) : (
            <Button type="button" onClick={onDone}>Done</Button>
          )}
        </div>
      </div>
    </div>
  )
}
