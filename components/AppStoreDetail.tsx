import Link from 'next/link'
import PublicFooter from '@/components/PublicFooter'
import StoreIcon from '@/components/StoreIcon'
import StoreOpenLink from '@/components/StoreOpenLink'
import { storeAppBlurb, type StoreApp } from '@/lib/app-store'

export default function AppStoreDetail({ app }: { app: StoreApp }) {
  return (
    <div className="store-page flex min-h-screen flex-col">
      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col px-4 py-8 sm:px-8 sm:py-12">
        <div className="store-topbar allay-header-safe">
          <Link href="/apps" className="inline-flex min-h-11 items-center text-sm font-semibold">Back to the App Store</Link>
          <span className="store-demo">Guest demo</span>
        </div>
        <header className="store-featured mt-6 p-5">
          <div className="flex items-start gap-4">
            <StoreIcon app={app} size="lg" />
            <div className="min-w-0">
              <p className="store-featured-kicker">{app.category}</p>
              <h1 className="mt-1 text-3xl font-semibold">{app.name}</h1>
              {app.tagline ? <p className="mt-2 text-base leading-relaxed">{app.tagline}</p> : null}
              <p className="mt-3"><span className="store-free">FREE</span></p>
            </div>
          </div>
          <p className="mt-5">
            <StoreOpenLink app={app} className="store-open">Open</StoreOpenLink>
          </p>
        </header>

        <section className="store-card mt-8 p-4" aria-labelledby="app-clip">
          <h2 id="app-clip" className="text-lg font-semibold">Clip</h2>
          {app.previewClip ? (
            <video className="mt-3 w-full rounded-[16px]" src={app.previewClip} poster={app.previewPoster} muted loop playsInline controls />
          ) : app.clip.endsWith('.gif') ? (
            <img src={app.clip} alt={`${app.name} clip`} className="mt-3 w-full rounded-[16px]" />
          ) : (
            <img src={app.previewPoster || app.clip} alt={`${app.name} preview`} className="mt-3 w-full rounded-[16px]" />
          )}
        </section>

        <section className="store-card mt-8 p-4" aria-labelledby="app-screenshots">
          <h2 id="app-screenshots" className="text-lg font-semibold">Screenshots</h2>
          <ul className="mt-3 grid gap-3">
            {app.screenshots.map((src, index) => (
              <li key={src}>
                <img src={src} alt={`${app.name} screenshot ${index + 1}`} className="w-full rounded-[16px]" />
              </li>
            ))}
          </ul>
        </section>

        <section className="store-card mt-8 p-4" aria-labelledby="app-about">
          <h2 id="app-about" className="text-lg font-semibold">What it does</h2>
          <p className="store-muted mt-3 text-base leading-relaxed">{storeAppBlurb(app)}</p>
          {app.whatItDoes?.length ? (
            <ul className="store-muted mt-3 list-disc space-y-1 pl-5 text-base leading-relaxed">
              {app.whatItDoes.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          ) : null}
          {app.description && app.tagline ? <p className="store-muted mt-3 text-base leading-relaxed">{app.tagline}</p> : null}
        </section>
      </main>
      <PublicFooter />
    </div>
  )
}
