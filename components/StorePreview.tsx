import type { StoreApp } from '@/lib/app-store'

export default function StorePreview({ app }: { app: StoreApp }) {
  const poster = app.previewPoster || app.screenshots[0]
  return (
    <span className="store-preview">
      <img src={poster} alt="" className="store-preview-media" />
    </span>
  )
}
