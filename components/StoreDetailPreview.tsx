'use client'

import { useRef, useState } from 'react'
import type { StoreApp } from '@/lib/app-store'

export default function StoreDetailPreview({ app }: { app: StoreApp }) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const [started, setStarted] = useState(false)
  const [muted, setMuted] = useState(true)
  const poster = app.previewPoster || app.screenshots[0]
  const clip = app.previewClip

  if (!clip) {
    return <img src={poster} alt={`${app.name} preview`} className="mt-3 w-full rounded-[16px]" />
  }

  async function playMuted() {
    const video = videoRef.current
    if (!video) return
    video.muted = true
    setMuted(true)
    setStarted(true)
    await video.play().catch(() => {})
  }

  function toggleMute() {
    const video = videoRef.current
    if (!video) return
    const next = !video.muted
    video.muted = next
    setMuted(next)
  }

  return (
    <div className="store-detail-preview mt-3">
      <video
        ref={videoRef}
        className="w-full rounded-[16px]"
        src={clip}
        poster={poster}
        muted
        playsInline
        preload="metadata"
        controls={started}
      />
      {!started ? (
        <button type="button" className="store-play" onClick={() => void playMuted()}>
          Play
        </button>
      ) : (
        <button type="button" className="store-unmute" onClick={toggleMute}>
          {muted ? 'Unmute' : 'Mute'}
        </button>
      )}
    </div>
  )
}
