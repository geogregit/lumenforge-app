'use client'

import Link from 'next/link'
import { useState } from 'react'
import PublicFooter from '@/components/PublicFooter'
import { business } from '@/config/business'
import { STUDY_LIMIT_MESSAGE, STUDY_TOPIC_MAX, type StudyPlan } from '@/lib/study'

export default function StudyPage() {
  const [topic, setTopic] = useState('')
  const [plan, setPlan] = useState<StudyPlan | null>(null)
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const [playing, setPlaying] = useState<number | null>(null)

  async function buildPlan(event: React.FormEvent) {
    event.preventDefault()
    setBusy(true)
    setMessage('')
    setPlan(null)
    try {
      const response = await fetch('/api/study/plan', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ topic }),
      })
      const data = await response.json().catch(() => ({})) as { plan?: StudyPlan; message?: string }
      if (!response.ok || !data.plan) {
        setMessage(data.message || STUDY_LIMIT_MESSAGE)
        return
      }
      setPlan(data.plan)
    } catch {
      setMessage(STUDY_LIMIT_MESSAGE)
    } finally {
      setBusy(false)
    }
  }

  async function playLesson(index: number, text: string) {
    setPlaying(index)
    setMessage('')
    try {
      const response = await fetch('/api/study/narrate', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ text }),
      })
      const type = response.headers.get('content-type') || ''
      if (!response.ok || !type.includes('audio')) {
        const data = await response.json().catch(() => ({})) as { message?: string }
        setMessage(data.message || STUDY_LIMIT_MESSAGE)
        return
      }
      const blob = await response.blob()
      const url = URL.createObjectURL(blob)
      const audio = new Audio(url)
      audio.onended = () => {
        URL.revokeObjectURL(url)
        setPlaying(null)
      }
      await audio.play()
    } catch {
      setMessage(STUDY_LIMIT_MESSAGE)
      setPlaying(null)
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-canvas">
      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col px-4 py-10 sm:px-8 sm:py-16">
        <header className="allay-header-safe max-w-2xl">
          <p className="mb-4 flex items-center gap-2 text-sm font-semibold tracking-[0.14em] text-ink">
            <img src={business.logo.mark} alt="" width={26} height={26} className="h-[26px] w-[26px] object-contain" />
            <Link href="/apps" className="hover:text-ink">{business.name}</Link>
          </p>
          <p className="text-sm font-medium tracking-wide text-brand">{business.legalName}</p>
          <p className="mt-3 inline-flex border border-[rgba(56,189,248,0.28)] px-2 py-0.5 text-xs font-medium text-brand">Guest demo</p>
          <h1 className="mt-2 font-sans text-3xl font-semibold tracking-tight text-ink sm:text-5xl">Narrated study lessons</h1>
          <p className="mt-4 text-base leading-relaxed text-[#8ba7c7]">
            Type a topic, certification, or interview goal. Allay builds 3 to 5 short lessons you can play.
          </p>
        </header>

        <form onSubmit={(event) => void buildPlan(event)} className="mt-8 max-w-xl">
          <label className="block text-sm font-medium text-ink" htmlFor="study-topic">Topic</label>
          <textarea
            id="study-topic"
            value={topic}
            maxLength={STUDY_TOPIC_MAX}
            onChange={(event) => setTopic(event.target.value.slice(0, STUDY_TOPIC_MAX))}
            className="mt-2 min-h-28 w-full border border-[rgba(56,189,248,0.28)] bg-[#07101f] px-4 py-3 text-ink outline-none"
            placeholder="Example: CompTIA A+ interview prep"
          />
          <p className="mt-2 text-xs text-[#8ba7c7]">{topic.length}/{STUDY_TOPIC_MAX}</p>
          <button
            type="submit"
            disabled={busy || topic.trim().length < 2}
            className="mt-4 inline-flex items-center justify-center bg-brand px-4 py-2 text-sm font-medium text-brand-foreground hover:opacity-90 disabled:opacity-50"
          >
            {busy ? 'Building lessons…' : 'Build study plan'}
          </button>
        </form>

        {message ? <p className="mt-6 max-w-xl text-sm leading-relaxed text-brand" data-testid="study-message">{message}</p> : null}

        {plan ? (
          <ol className="mt-8 space-y-4" data-testid="study-plan">
            {plan.lessons.map((lesson, index) => (
              <li key={`${lesson.title}-${index}`} className="border border-[rgba(56,189,248,0.28)] bg-[rgba(8,18,34,0.82)] p-4">
                <p className="text-xs tracking-wide text-brand">Lesson {index + 1}</p>
                <h2 className="mt-1 text-lg font-semibold text-ink">{lesson.title}</h2>
                {lesson.summary ? <p className="mt-2 text-sm leading-relaxed text-[#8ba7c7]">{lesson.summary}</p> : null}
                <button
                  type="button"
                  className="mt-3 inline-flex items-center justify-center bg-brand px-4 py-2 text-sm font-medium text-brand-foreground hover:opacity-90"
                  onClick={() => void playLesson(index, lesson.narration)}
                  disabled={playing === index}
                >
                  {playing === index ? 'Playing…' : 'Play narration'}
                </button>
              </li>
            ))}
          </ol>
        ) : null}
      </main>
      <PublicFooter />
    </div>
  )
}
