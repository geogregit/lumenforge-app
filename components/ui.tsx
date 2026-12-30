'use client'

import { useEffect, useId, useRef, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react'

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

export const inputClass = 'w-full rounded-xl border border-[rgba(56,189,248,0.28)] bg-[#07101f] px-4 py-3 text-ink shadow-sm outline-none placeholder:text-[#8ba7c7] focus:border-brand focus:ring-2 focus:ring-brand/20'
export const labelClass = 'block text-sm font-medium text-ink'

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger'

export function buttonClass(variant: ButtonVariant = 'primary', className = '') {
  const variants: Record<ButtonVariant, string> = {
    primary: 'bg-brand text-brand-foreground hover:opacity-90',
    secondary: 'border border-[rgba(56,189,248,0.28)] bg-[rgba(8,18,34,0.82)] text-ink hover:border-brand/40',
    ghost: 'text-[#8ba7c7] hover:text-ink',
    danger: 'text-red-300 hover:bg-red-950/40',
  }
  return `inline-flex items-center justify-center rounded-lg px-4 py-2 text-sm font-medium transition disabled:cursor-not-allowed disabled:opacity-50 ${variants[variant]} ${className}`
}

export function Button({ variant = 'primary', className = '', type = 'button', ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: ButtonVariant }) {
  return <button type={type} className={buttonClass(variant, className)} {...props} />
}

export function TextField({ label, className = '', ...props }: InputHTMLAttributes<HTMLInputElement> & { label?: string }) {
  const field = <input className={`${inputClass} ${className}`} {...props} />
  if (!label) return field
  return (
    <label className={labelClass}>
      {label}
      <span className="mt-1 block font-normal">{field}</span>
    </label>
  )
}

export function SelectField({ label, className = '', children, ...props }: SelectHTMLAttributes<HTMLSelectElement> & { label?: string }) {
  const field = (
    <select className={`${inputClass} ${className}`} {...props}>
      {children}
    </select>
  )
  if (!label) return field
  return (
    <label className={labelClass}>
      {label}
      <span className="mt-1 block font-normal">{field}</span>
    </label>
  )
}

export function TextArea({ label, className = '', ...props }: TextareaHTMLAttributes<HTMLTextAreaElement> & { label?: string }) {
  const field = <textarea className={`${inputClass} ${className}`} {...props} />
  if (!label) return field
  return (
    <label className={labelClass}>
      {label}
      <span className="mt-1 block font-normal">{field}</span>
    </label>
  )
}

export function Page({ children, width = 'max-w-6xl' }: { children: ReactNode; width?: string }) {
  return <div className={`mx-auto px-4 py-6 sm:px-8 sm:py-10 ${width}`}>{children}</div>
}

export function PageHeader({ eyebrow, title, description, actions }: { eyebrow?: string; title: string; description?: string; actions?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <header className="max-w-2xl">
        {eyebrow && <p className="text-sm font-medium tracking-wide text-brand">{eyebrow}</p>}
        <h1 className={`font-sans text-3xl font-semibold tracking-tight text-ink sm:text-4xl ${eyebrow ? 'mt-1' : ''}`}>{title}</h1>
        {description && <p className="mt-2 text-base text-[#8ba7c7]">{description}</p>}
      </header>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  )
}

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`rounded-2xl border border-[rgba(56,189,248,0.28)] bg-[rgba(8,18,34,0.82)] p-5 shadow-sm ${className}`}>{children}</div>
}

export function EmptyState({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="rounded-2xl border border-dashed border-[rgba(56,189,248,0.28)] bg-[rgba(8,18,34,0.82)] px-6 py-10 text-center">
      <p className="text-[#8ba7c7]">{children}</p>
      {action && <div className="mt-4 flex flex-wrap items-center justify-center gap-2">{action}</div>}
    </div>
  )
}

export function Chip({ active, onClick, children }: { active?: boolean; onClick?: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`shrink-0 rounded-full px-3 py-1.5 text-sm font-medium transition ${
        active ? 'bg-brand text-brand-foreground' : 'border border-[rgba(56,189,248,0.28)] bg-[rgba(8,18,34,0.82)] text-[#8ba7c7] hover:border-brand/40'
      }`}
    >
      {children}
    </button>
  )
}

export function Modal({
  open,
  title,
  description,
  onDismiss,
  children,
  focusKey = 'default',
  wide = false,
}: {
  open: boolean
  title: string
  description?: string
  onDismiss: () => void
  children: ReactNode
  focusKey?: string
  wide?: boolean
}) {
  const panelRef = useRef<HTMLDivElement>(null)
  const dismissRef = useRef(onDismiss)
  const previouslyFocused = useRef<HTMLElement | null>(null)
  const titleId = useId()
  const descriptionId = useId()

  useEffect(() => {
    dismissRef.current = onDismiss
  }, [onDismiss])

  useEffect(() => {
    if (!open) return
    previouslyFocused.current = document.activeElement instanceof HTMLElement ? document.activeElement : null
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = previousOverflow
      previouslyFocused.current?.focus()
    }
  }, [open])

  useEffect(() => {
    if (!open) return
    const panel = panelRef.current
    panel?.focus()

    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        event.preventDefault()
        dismissRef.current()
        return
      }
      if (event.key !== 'Tab' || !panel) return
      const items = [...panel.querySelectorAll<HTMLElement>(FOCUSABLE)]
      if (items.length === 0) {
        event.preventDefault()
        panel.focus()
        return
      }
      const firstItem = items[0]
      const lastItem = items[items.length - 1]
      const active = document.activeElement
      if (active === panel || !panel.contains(active)) {
        event.preventDefault()
        ;(event.shiftKey ? lastItem : firstItem).focus()
        return
      }
      if (event.shiftKey && active === firstItem) {
        event.preventDefault()
        lastItem.focus()
      } else if (!event.shiftKey && active === lastItem) {
        event.preventDefault()
        firstItem.focus()
      }
    }

    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open, focusKey])

  if (!open) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#040811]/70 p-4" onMouseDown={() => dismissRef.current()}>
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={description ? descriptionId : undefined}
        tabIndex={-1}
        className={`max-h-[min(42rem,calc(100vh-2rem))] w-full overflow-y-auto rounded-2xl border border-[rgba(56,189,248,0.28)] bg-[rgba(8,18,34,0.94)] p-6 shadow-xl outline-none ${wide ? 'max-w-2xl' : 'max-w-md'}`}
        onMouseDown={(event) => event.stopPropagation()}
      >
        <h2 id={titleId} className="font-sans text-2xl text-ink">{title}</h2>
        {description && <p id={descriptionId} className="mt-2 text-sm text-[#8ba7c7]">{description}</p>}
        <div className="mt-4">{children}</div>
      </div>
    </div>
  )
}
