'use client'

import Link from 'next/link'
import { useEffect, useMemo, useState } from 'react'
import PublicFooter from '@/components/PublicFooter'
import StoreIcon from '@/components/StoreIcon'
import StoreOpenLink from '@/components/StoreOpenLink'
import { APP_STORE_TITLE, STORE_APPEARANCE_PATH, STORE_APPS, STORE_TABS, storeDetailPath, type StoreApp, type StoreTab } from '@/lib/app-store'
import { appsForSlugs, filterStoreApps, readFavorites, readRecent, toggleFavorite } from '@/lib/store-prefs'

function AppTile({ app, favorite, onFavorite }: { app: StoreApp; favorite: boolean; onFavorite: (slug: string) => void }) {
  return (
    <li className="store-card store-tile flex flex-col gap-3 p-4">
      <div className="flex items-start gap-3">
        <StoreOpenLink app={app} className="flex min-h-14 min-w-0 flex-1 items-start gap-3">
          <StoreIcon app={app} />
          <span className="min-w-0">
            <span className="flex flex-wrap items-center gap-2">
              <span className="text-base font-semibold">{app.name}</span>
              <span className="store-free">FREE</span>
            </span>
            {app.tagline ? <span className="store-muted mt-1 block text-sm leading-relaxed">{app.tagline}</span> : null}
          </span>
        </StoreOpenLink>
        <button
          type="button"
          className="store-fav shrink-0"
          aria-pressed={favorite}
          aria-label={favorite ? `Remove ${app.name} from Favorites` : `Add ${app.name} to Favorites`}
          onClick={() => onFavorite(app.slug)}
        >
          {favorite ? '★' : '☆'}
        </button>
      </div>
      {app.description ? <p className="store-muted text-sm leading-relaxed">{app.description}</p> : null}
      <div className="mt-auto flex flex-wrap items-center gap-2">
        <StoreOpenLink app={app} className="store-open">Open</StoreOpenLink>
        <Link href={storeDetailPath(app.slug)} className="store-details">
          Details
        </Link>
      </div>
    </li>
  )
}

function AppRow({ title, apps, favorites, onFavorite }: { title: string; apps: StoreApp[]; favorites: string[]; onFavorite: (slug: string) => void }) {
  if (!apps.length) return null
  return (
    <section className="mt-8" aria-labelledby={`store-${title.replace(/\s+/g, '-').toLowerCase()}`}>
      <h2 id={`store-${title.replace(/\s+/g, '-').toLowerCase()}`} className="text-sm font-semibold tracking-[0.14em]">{title}</h2>
      <ul className="mt-4 grid gap-4 sm:grid-cols-2">
        {apps.map((app) => (
          <AppTile key={app.slug} app={app} favorite={favorites.includes(app.slug)} onFavorite={onFavorite} />
        ))}
      </ul>
    </section>
  )
}

export default function AppStore() {
  const [query, setQuery] = useState('')
  const [tab, setTab] = useState<StoreTab>('All')
  const [favorites, setFavorites] = useState<string[]>([])
  const [recent, setRecent] = useState<string[]>([])
  const featured = STORE_APPS.find((app) => app.featured) ?? STORE_APPS[0]

  useEffect(() => {
    setFavorites(readFavorites())
    setRecent(readRecent())
  }, [])

  const visible = useMemo(() => filterStoreApps(query, tab), [query, tab])
  const searching = query.trim().length > 0 || tab !== 'All'

  function onFavorite(slug: string) {
    setFavorites(toggleFavorite(slug))
  }

  return (
    <div className="store-page flex min-h-screen flex-col">
      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col px-4 py-8 sm:px-8 sm:py-12">
        <header className="allay-header-safe">
          <div className="store-topbar">
            <p className="text-lg font-semibold tracking-tight sm:text-xl">{APP_STORE_TITLE}</p>
            <div className="store-topbar-actions">
              <span className="store-demo">Guest demo</span>
              <Link href={STORE_APPEARANCE_PATH} className="inline-flex min-h-11 items-center text-sm font-semibold">
                Settings
              </Link>
            </div>
          </div>
          <p className="store-muted mt-4 text-base leading-relaxed">Nine free apps from Allay Abode LLC</p>
        </header>

        <section className="store-featured store-tile mt-8 p-5 sm:p-6" aria-labelledby="featured-app">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
            <StoreIcon app={featured} size="lg" />
            <div className="min-w-0 flex-1">
              <p className="store-featured-kicker">FEATURED</p>
              <h2 id="featured-app" className="mt-1 text-2xl font-semibold sm:text-3xl">{featured.name}</h2>
              {featured.tagline ? <p className="mt-1 text-sm leading-relaxed sm:text-base">{featured.tagline}</p> : null}
            </div>
            <div className="flex flex-wrap gap-2">
              <StoreOpenLink app={featured} className="store-open">Open</StoreOpenLink>
              <Link href={storeDetailPath(featured.slug)} className="store-details-pill">Details</Link>
            </div>
          </div>
        </section>

        <div className="mt-8">
          <label htmlFor="store-search" className="text-sm font-semibold">Search apps</label>
          <input
            id="store-search"
            className="store-search mt-2"
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search by name or what it does"
            autoComplete="off"
          />
        </div>

        <div className="mt-4 flex flex-wrap gap-2" role="tablist" aria-label="App categories">
          {STORE_TABS.map((item) => (
            <button
              key={item}
              type="button"
              role="tab"
              className="store-chip max-w-full"
              aria-selected={tab === item}
              onClick={() => setTab(item)}
            >
              {item}
            </button>
          ))}
        </div>

        {!searching ? (
          <>
            <AppRow title="Recently used" apps={appsForSlugs(recent)} favorites={favorites} onFavorite={onFavorite} />
            <AppRow title="Favorites" apps={appsForSlugs(favorites)} favorites={favorites} onFavorite={onFavorite} />
          </>
        ) : null}

        <section className="mt-8" aria-labelledby="store-results">
          <h2 id="store-results" className="text-sm font-semibold tracking-[0.14em]">{searching ? 'Results' : 'All apps'}</h2>
          {visible.length ? (
            <ul className="mt-4 grid gap-4 sm:grid-cols-2">
              {visible.map((app) => (
                <AppTile key={app.slug} app={app} favorite={favorites.includes(app.slug)} onFavorite={onFavorite} />
              ))}
            </ul>
          ) : (
            <p className="store-muted mt-4">No apps match that search.</p>
          )}
        </section>
      </main>
      <PublicFooter />
    </div>
  )
}
