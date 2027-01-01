import Link from 'next/link'
import PublicFooter from '@/components/PublicFooter'
import { business } from '@/config/business'
import { APP_STORE_TITLE, STORE_APPS, STORE_CATEGORIES, STORE_COUNT_LINE, type StoreApp } from '@/lib/app-store'

function StoreIcon({ app }: { app: StoreApp }) {
  return (
    <span
      className="inline-flex h-14 w-14 shrink-0 items-center justify-center"
      style={{ background: app.color, borderRadius: 0 }}
      aria-hidden="true"
    >
      {app.icon === 'grid' ? (
        <svg viewBox="0 0 24 24" className="h-7 w-7" fill="none" stroke="#041018" strokeWidth="2">
          <rect x="3" y="3" width="7" height="7" />
          <rect x="14" y="3" width="7" height="7" />
          <rect x="3" y="14" width="7" height="7" />
          <rect x="14" y="14" width="7" height="7" />
        </svg>
      ) : app.icon === 'briefcase' ? (
        <svg viewBox="0 0 24 24" className="h-7 w-7" fill="none" stroke="#041018" strokeWidth="2">
          <rect x="3" y="7" width="18" height="13" />
          <path d="M8 7V5h8v2" />
          <path d="M3 12h18" />
        </svg>
      ) : app.icon === 'video' ? (
        <svg viewBox="0 0 24 24" className="h-7 w-7" fill="none" stroke="#041018" strokeWidth="2">
          <rect x="3" y="5" width="18" height="14" />
          <path d="M10 9l6 3-6 3z" fill="#041018" stroke="none" />
        </svg>
      ) : (
        <img src={business.logo.mark} alt="" width={28} height={28} className="h-7 w-7 object-contain" />
      )}
    </span>
  )
}

export default function AppStore() {
  return (
    <div className="flex min-h-screen flex-col bg-canvas">
      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col px-4 py-10 sm:px-8 sm:py-16">
        <header className="allay-header-safe max-w-3xl">
          <p className="mb-4 flex items-center gap-2 text-sm font-semibold tracking-[0.14em] text-ink">
            <img src={business.logo.mark} alt="" width={26} height={26} className="h-[26px] w-[26px] object-contain" />
            <Link href="/" className="hover:text-ink">{business.name}</Link>
          </p>
          <p className="text-sm font-medium tracking-wide text-brand">{business.legalName}</p>
          <h1 className="mt-2 font-sans text-3xl font-semibold tracking-tight text-ink sm:text-5xl">{APP_STORE_TITLE}</h1>
          <p className="mt-4 text-base leading-relaxed text-[#8ba7c7]">{STORE_COUNT_LINE}</p>
        </header>

        {STORE_CATEGORIES.map((category) => (
          <section key={category} className="mt-10" aria-labelledby={`store-${category}`}>
            <h2 id={`store-${category}`} className="text-sm font-semibold tracking-[0.14em] text-brand">{category}</h2>
            <ul className="mt-4 grid gap-4 sm:grid-cols-2">
              {STORE_APPS.filter((app) => app.category === category).map((app) => (
                <li key={app.name} className="flex gap-4 border border-[rgba(56,189,248,0.28)] bg-[rgba(8,18,34,0.82)] p-4">
                  <StoreIcon app={app} />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-base font-semibold text-ink">{app.name}</h3>
                      <span className="border border-[rgba(56,189,248,0.28)] px-2 py-0.5 text-xs font-medium text-brand">Free</span>
                    </div>
                    {app.tagline ? <p className="mt-1 text-sm leading-relaxed text-[#8ba7c7]">{app.tagline}</p> : null}
                    {app.description ? <p className="mt-1 text-sm leading-relaxed text-[#8ba7c7]">{app.description}</p> : null}
                    {app.whatItDoes?.length ? (
                      <div className="mt-2">
                        <p className="text-xs font-semibold tracking-wide text-brand">What it does</p>
                        <ul className="mt-1 list-disc space-y-1 pl-4 text-sm leading-relaxed text-[#8ba7c7]">
                          {app.whatItDoes.map((item) => (
                            <li key={item}>{item}</li>
                          ))}
                        </ul>
                      </div>
                    ) : null}
                    {app.screenshots?.length ? (
                      <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
                        {app.screenshots.map((src) => (
                          <img
                            key={src}
                            src={src}
                            alt=""
                            className="h-28 w-auto shrink-0 border border-[rgba(56,189,248,0.28)] object-cover"
                          />
                        ))}
                      </div>
                    ) : null}
                    {app.note ? <p className="mt-1 text-xs font-medium text-brand">{app.note}</p> : null}
                    <p className="mt-2 text-xs tracking-wide text-[#8ba7c7]">{app.category}</p>
                    <p className="mt-3">
                      {app.href.startsWith('/') ? (
                        <Link
                          href={app.href}
                          className="inline-flex items-center justify-center bg-brand px-4 py-2 text-sm font-medium text-brand-foreground hover:opacity-90"
                        >
                          Open
                        </Link>
                      ) : (
                        <a
                          href={app.href}
                          target="_blank"
                          rel="noopener"
                          className="inline-flex items-center justify-center bg-brand px-4 py-2 text-sm font-medium text-brand-foreground hover:opacity-90"
                        >
                          Open
                        </a>
                      )}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </main>
      <PublicFooter />
    </div>
  )
}
