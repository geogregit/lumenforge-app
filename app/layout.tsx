import type { Metadata } from 'next'
import { Suspense, type CSSProperties, type ReactNode } from 'react'
import AppShell from '@/components/AppShell'
import { business } from '@/config/business'
import './globals.css'

export const metadata: Metadata = {
  title: business.name,
  applicationName: business.name,
  description: business.tagline,
}

const brandStyle = {
  '--brand': business.colors.brand,
  '--brand-foreground': business.colors.brandForeground,
  '--accent': business.colors.accent,
  '--canvas': business.colors.canvas,
  '--ink': business.colors.ink,
} as CSSProperties

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className="bg-canvas text-ink" style={brandStyle}>
        <Suspense fallback={null}>
          <AppShell>{children}</AppShell>
        </Suspense>
      </body>
    </html>
  )
}
