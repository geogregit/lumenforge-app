import { business } from '@/config/business'
import type { StoreApp } from '@/lib/app-store'

export default function StoreIcon({ app, size = 'md' }: { app: StoreApp; size?: 'md' | 'lg' }) {
  const box = size === 'lg' ? 'h-16 w-16' : 'h-14 w-14'
  const glyph = size === 'lg' ? 'h-8 w-8' : 'h-7 w-7'
  return (
    <span
      className={`inline-flex ${box} shrink-0 items-center justify-center`}
      style={{ background: app.color, borderRadius: 0 }}
      aria-hidden="true"
    >
      {app.icon === 'grid' ? (
        <svg viewBox="0 0 24 24" className={glyph} fill="none" stroke="#041018" strokeWidth="2">
          <rect x="3" y="3" width="7" height="7" />
          <rect x="14" y="3" width="7" height="7" />
          <rect x="3" y="14" width="7" height="7" />
          <rect x="14" y="14" width="7" height="7" />
        </svg>
      ) : app.icon === 'briefcase' ? (
        <svg viewBox="0 0 24 24" className={glyph} fill="none" stroke="#041018" strokeWidth="2">
          <rect x="3" y="7" width="18" height="13" />
          <path d="M8 7V5h8v2" />
          <path d="M3 12h18" />
        </svg>
      ) : app.icon === 'video' ? (
        <svg viewBox="0 0 24 24" className={glyph} fill="none" stroke="#041018" strokeWidth="2">
          <rect x="3" y="5" width="18" height="14" />
          <path d="M10 9l6 3-6 3z" fill="#041018" stroke="none" />
        </svg>
      ) : (
        <img src={business.logo.mark} alt="" width={28} height={28} className={`${glyph} object-contain`} />
      )}
    </span>
  )
}
