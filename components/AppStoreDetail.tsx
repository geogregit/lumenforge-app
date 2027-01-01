import Link from 'next/link'
import PublicFooter from '@/components/PublicFooter'
import StoreIcon from '@/components/StoreIcon'
import StoreOpenLink from '@/components/StoreOpenLink'
import { storeAppBlurb, type StoreApp } from '@/lib/app-store'

export default function AppStoreDetail({ app }: { app: StoreApp }) {
  return (
    <div className="store-page flex min-h-screen flex-col">
      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col px-4 py-8 sm:px-8 sm:py-12">
        <p className="allay-header-safe">
          <Link href="/apps" className="inline-flex min-h-11 items-center text-sm font-semibold underline underline-offset-4">Back to the App Store</Link>
        </p>
        <header className="mt-4 flex items-start gap-4">
          <StoreIcon app={app} size="lg" />
          <div className="min-w-0">
            <p className="text-xs font-semibold tracking-[0.14em]">{app.category}</p>
            <h1 className="mt-1 text-3xl font-semibold">{app.name}</h1>
            {app.tagline ? <p className="store-muted mt-2 text-base leading-relaxed">{app.tagline}</p> : null}
            <p className="mt-2 text-xs font-medium">Free</p>
          </div>
        </header>

        <p className="mt-6">
          <StoreOpenLink app={app} className="store-open">Open</StoreOpenLink>
        </p>

        <section className="mt-8" aria-labelledby="app-clip">
          <h2 id="app-clip" className="text-lg font-semibold">Clip</h2>
          <img src={app.clip} alt={`${app.name} clip`} className="store-card mt-3 w-full" />
        </section>

        <section className="mt-8" aria-labelledby="app-screenshots">
          <h2 id="app-screenshots" className="text-lg font-semibold">Screenshots</h2>
          <ul className="mt-3 grid gap-3">
            {app.screenshots.map((src, index) => (
              <li key={src}>
                <img src={src} alt={`${app.name} screenshot ${index + 1}`} className="store-card w-full" />
              </li>
            ))}
          </ul>
        </section>

        <section className="mt-8" aria-labelledby="app-about">
          <h2 id="app-about" className="text-lg font-semibold">What it does</h2>
          <p className="store-muted mt-3 text-base leading-relaxed">{storeAppBlurb(app)}</p>
          {app.description && app.tagline ? <p className="store-muted mt-3 text-base leading-relaxed">{app.tagline}</p> : null}
        </section>
      </main>
      <PublicFooter />
    </div>
  )
}
