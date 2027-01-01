import { business } from '@/config/business'
import type { StoreApp, StoreIconName } from '@/lib/app-store'

function Glyph({ icon, className }: { icon: StoreIconName | 'home'; className: string }) {
  if (icon === 'grid') {
    return (
      <svg viewBox="0 0 24 24" className={className} fill="none" stroke="#041018" strokeWidth="2">
        <rect x="3" y="3" width="7" height="7" />
        <rect x="14" y="3" width="7" height="7" />
        <rect x="3" y="14" width="7" height="7" />
        <rect x="14" y="14" width="7" height="7" />
      </svg>
    )
  }
  if (icon === 'briefcase') {
    return (
      <svg viewBox="0 0 24 24" className={className} fill="none" stroke="#041018" strokeWidth="2">
        <rect x="3" y="7" width="18" height="13" />
        <path d="M8 7V5h8v2" />
        <path d="M3 12h18" />
      </svg>
    )
  }
  if (icon === 'video') {
    return (
      <svg viewBox="0 0 24 24" className={className} fill="none" stroke="#041018" strokeWidth="2">
        <rect x="3" y="5" width="18" height="14" />
        <path d="M10 9l6 3-6 3z" fill="#041018" stroke="none" />
      </svg>
    )
  }
  if (icon === 'phone') {
    return (
      <svg viewBox="0 0 24 24" className={className} fill="none" stroke="#041018" strokeWidth="2">
        <path d="M7 3h4l1 4-2 1a12 12 0 0 0 6 6l1-2 4 1v4c0 1-1 2-2 2C10 19 5 14 5 5c0-1 1-2 2-2z" />
      </svg>
    )
  }
  if (icon === 'building') {
    return (
      <svg viewBox="0 0 24 24" className={className} fill="none" stroke="#041018" strokeWidth="2">
        <path d="M4 20V6l8-3 8 3v14" />
        <path d="M9 20v-6h6v6" />
        <path d="M9 10h.01M15 10h.01M9 14h.01M15 14h.01" />
      </svg>
    )
  }
  if (icon === 'wrench') {
    return (
      <svg viewBox="0 0 24 24" className={className} fill="none" stroke="#041018" strokeWidth="2">
        <path d="M14 7a4 4 0 0 0 5 5l-8 8-3-3 8-8a4 4 0 0 0-2-2z" />
      </svg>
    )
  }
  if (icon === 'people') {
    return (
      <svg viewBox="0 0 24 24" className={className} fill="none" stroke="#041018" strokeWidth="2">
        <circle cx="9" cy="8" r="3" />
        <circle cx="16" cy="9" r="2.5" />
        <path d="M3 19c1-3 3-5 6-5s5 2 6 5" />
        <path d="M14 19c.4-2 1.6-3.4 3.5-3.4 1.6 0 2.8 1 3.5 2.6" />
      </svg>
    )
  }
  if (icon === 'chat') {
    return (
      <svg viewBox="0 0 24 24" className={className} fill="none" stroke="#041018" strokeWidth="2">
        <path d="M5 6h14v9H9l-4 3z" />
      </svg>
    )
  }
  if (icon === 'heart') {
    return (
      <svg viewBox="0 0 24 24" className={className} fill="none" stroke="#041018" strokeWidth="2">
        <path d="M12 20s-7-4.4-7-9a4 4 0 0 1 7-2 4 4 0 0 1 7 2c0 4.6-7 9-7 9z" />
      </svg>
    )
  }
  if (icon === 'chart') {
    return (
      <svg viewBox="0 0 24 24" className={className} fill="none" stroke="#041018" strokeWidth="2">
        <path d="M4 19h16" />
        <path d="M7 16V10" />
        <path d="M12 16V7" />
        <path d="M17 16v-4" />
      </svg>
    )
  }
  if (icon === 'home') {
    return (
      <svg viewBox="0 0 24 24" className={className} fill="none" stroke="#041018" strokeWidth="2">
        <path d="M4 11 12 4l8 7" />
        <path d="M7 10v9h10v-9" />
      </svg>
    )
  }
  return <img src={business.logo.mark} alt="" width={28} height={28} className={`${className} object-contain`} />
}

export default function StoreIcon({ app, size = 'md' }: { app: StoreApp; size?: 'md' | 'lg' }) {
  const box = size === 'lg' ? 'h-16 w-16' : 'h-14 w-14'
  const glyph = size === 'lg' ? 'h-8 w-8' : 'h-7 w-7'
  return (
    <span
      className={`inline-flex ${box} shrink-0 items-center justify-center`}
      style={{ background: app.color, borderRadius: 0 }}
      aria-hidden="true"
    >
      <Glyph icon={app.icon} className={glyph} />
    </span>
  )
}

export function StoreTabIcon({ icon, color }: { icon: StoreIconName | 'home'; color: string }) {
  return (
    <span className="store-tab-icon" style={{ background: color }} aria-hidden="true">
      <Glyph icon={icon} className="h-4 w-4" />
    </span>
  )
}
