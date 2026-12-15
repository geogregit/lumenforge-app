import type { Metadata } from 'next'
import { Source_Serif_4 } from 'next/font/google'
import { Suspense, type CSSProperties, type ReactNode } from 'react'
import AppShell from '@/components/AppShell'
import { business } from '@/config/business'
import './globals.css'

const sourceSerif = Source_Serif_4({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-source-serif',
})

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
    <html lang="en" className={sourceSerif.variable}>
      <body className="bg-canvas font-serif text-ink" style={brandStyle}>
        <Suspense fallback={null}>
          <AppShell>{children}</AppShell>
        </Suspense>
      </body>
    </html>
  )
}
