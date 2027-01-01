import type { Metadata, Viewport } from 'next'
import { Figtree, IBM_Plex_Mono } from 'next/font/google'
import { Suspense, type CSSProperties, type ReactNode } from 'react'
import Allay from '@/components/Allay'
import AppShell from '@/components/AppShell'
import { business } from '@/config/business'
import { STORE_THEME_BOOTSTRAP } from '@/lib/store-prefs'
import './globals.css'
import '@/src/allay/allay.css'
import './store.css'

const sans = Figtree({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-figtree',
})

const mono = IBM_Plex_Mono({
  subsets: ['latin'],
  weight: ['400', '500'],
  display: 'swap',
  variable: '--font-ibm-plex-mono',
})

export const metadata: Metadata = {
  title: business.name,
  applicationName: 'ALLAYABODE',
  description: business.tagline,
  manifest: '/manifest.webmanifest',
  icons: {
    icon: [
      { url: '/favicon.ico', sizes: 'any' },
      { url: '/icon-192.png', sizes: '192x192', type: 'image/png' },
      { url: '/icon-512.png', sizes: '512x512', type: 'image/png' },
    ],
    apple: [{ url: '/apple-touch-icon.png', sizes: '180x180', type: 'image/png' }],
  },
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#040811',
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
    <html lang="en" className={`${sans.variable} ${mono.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: STORE_THEME_BOOTSTRAP }} />
      </head>
      <body className="bg-canvas font-sans text-ink" style={brandStyle}>
        <Suspense fallback={null}>
          <AppShell>{children}</AppShell>
        </Suspense>
        <Suspense fallback={null}>
          <Allay />
        </Suspense>
      </body>
    </html>
  )
}
