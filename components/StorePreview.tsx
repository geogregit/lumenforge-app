'use client'

import { useEffect, useRef, useState } from 'react'
import type { StoreApp } from '@/lib/app-store'

function reducedMotion() {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

export default function StorePreview({ app }: { app: StoreApp }) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const [active, setActive] = useState(false)
  const poster = app.previewPoster || app.screenshots[0]
  const clip = app.previewClip

  useEffect(() => {
    const video = videoRef.current
    if (!video) return
    video.muted = true
    if (active && clip && !reducedMotion()) {
      video.play().catch(() => {})
    } else {
      video.pause()
      video.currentTime = 0
    }
  }, [active, clip])

  return (
    <span
      className="store-preview"
      onPointerEnter={(event) => {
        if (event.pointerType === 'mouse') setActive(true)
      }}
      onPointerLeave={(event) => {
        if (event.pointerType === 'mouse') setActive(false)
      }}
      onPointerDown={(event) => {
        if (event.pointerType !== 'mouse') setActive(true)
      }}
    >
      <img src={poster} alt="" className="store-preview-media" />
      {clip ? (
        <video
          ref={videoRef}
          className={`store-preview-media store-preview-video${active ? ' is-active' : ''}`}
          src={clip}
          poster={poster}
          muted
          loop
          playsInline
          preload="none"
        />
      ) : null}
    </span>
  )
}
