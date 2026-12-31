'use client'

import { useEffect, useMemo, useState } from 'react'
import { AllayCore } from '@/src/allay/AllayCore'
import { playAllayUrl, unlockAllayAudio } from '@/src/allay/audioSession'
import { fetchAllaySpeech } from '@/lib/client/voiceMode'
import { buildTourSteps, greetingText, type TourFeature } from '@/lib/allay-tour'
import { Button } from '@/components/ui'

type Phase = 'greeting' | 'tour'

export default function AllayGreeting({
  name,
  modules,
  apps,
  categories,
  onSkip,
  onDone,
}: {
  name?: string | null
  modules?: string[]
  apps?: { name: string; href: string; category_id?: string | null }[]
  categories?: { id: string; name: string }[]
  onSkip: () => void
  onDone: () => void
}) {
  const steps = useMemo(() => buildTourSteps({ modules, apps, categories }), [modules, apps, categories])
  const greeting = greetingText(name)
  const [phase, setPhase] = useState<Phase>('greeting')
  const [step, setStep] = useState(0)
  const [spoken, setSpoken] = useState(false)
  const [spot, setSpot] = useState<{ top: number; left: number; width: number; height: number } | null>(null)
  const current = steps[step]

  useEffect(() => {
    const update = () => {
      if (phase !== 'tour' || !current) {
        setSpot(null)
        return
      }
      const node = document.querySelector(`[data-tour="${current.target}"]`)
      if (!node) {
        setSpot(null)
        return
      }
      const box = node.getBoundingClientRect()
      setSpot({ top: box.top - 6, left: box.left - 6, width: box.width + 12, height: box.height + 12 })
    }
    const frame = window.requestAnimationFrame(update)
    window.addEventListener('resize', update)
    window.addEventListener('scroll', update, true)
    return () => {
      window.cancelAnimationFrame(frame)
      window.removeEventListener('resize', update)
      window.removeEventListener('scroll', update, true)
    }
  }, [phase, current])

  async function speakGreeting() {
    if (spoken) return
    setSpoken(true)
    try {
      await unlockAllayAudio()
      const url = await fetchAllaySpeech(greeting, 'English', 3)
      if (!url) return
      await playAllayUrl(url, () => undefined)
    } catch (error) {
      console.warn('[Allay speech] greeting playback failed', error)
    }
  }

  function onBlankTap() {
    if (!spoken) {
      void speakGreeting()
      return
    }
    onSkip()
  }

  return (
    <div
      className="fixed inset-0 z-[80] bg-[rgba(4,8,17,0.82)]"
      data-testid="allay-greeting"
      onClick={phase === 'greeting' ? onBlankTap : undefined}
    >
      {phase === 'greeting' ? (
        <div className="flex h-full flex-col items-center justify-center px-4 text-center">
          <div className="allay-greeting-orb" data-testid="allay-greeting-orb" aria-hidden="true">
            <AllayCore state="standby" />
          </div>
          <p className="mt-6 max-w-xl font-sans text-2xl font-semibold tracking-tight text-ink sm:text-3xl">{greeting}</p>
          <p className="mt-2 text-sm text-[#8ba7c7]">{spoken ? 'Tap a blank area to skip, or take the tour.' : 'Tap once to hear Allay, then take the tour or skip.'}</p>
          <div className="mt-6 flex flex-wrap justify-center gap-3" onClick={(event) => event.stopPropagation()}>
            <Button type="button" onClick={() => { void speakGreeting(); setStep(0); setPhase('tour') }}>Take the tour</Button>
            <Button type="button" variant="secondary" onClick={onSkip}>Skip</Button>
          </div>
        </div>
      ) : (
        <>
          {spot && (
            <div
              className="pointer-events-none fixed z-[81] rounded-2xl ring-2 ring-cyan-300 shadow-[0_0_0_9999px_rgba(4,8,17,0.62)]"
              style={{ top: spot.top, left: spot.left, width: spot.width, height: spot.height }}
              data-testid="allay-tour-spotlight"
            />
          )}
          <div className="fixed inset-x-0 bottom-0 z-[82] p-4" onClick={(event) => event.stopPropagation()}>
            <div className="mx-auto max-w-lg rounded-2xl border border-[rgba(56,189,248,0.28)] bg-[rgba(8,18,34,0.94)] p-5 shadow-xl">
              <p className="text-sm font-medium text-brand">Step {step + 1} of {steps.length}</p>
              <h2 className="mt-1 font-sans text-2xl text-ink">{current.title}</h2>
              <p className="mt-2 text-sm leading-relaxed text-[#8ba7c7]">{current.caption}</p>
              <div className="mt-4 flex flex-wrap justify-end gap-2">
                <Button type="button" variant="secondary" onClick={onSkip}>Skip</Button>
                {step > 0 && <Button type="button" variant="ghost" onClick={() => setStep((value) => value - 1)}>Back</Button>}
                {step < steps.length - 1 ? (
                  <Button type="button" onClick={() => setStep((value) => value + 1)}>Next</Button>
                ) : (
                  <Button type="button" onClick={onDone}>Done</Button>
                )}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  )
}

export type { TourFeature }
