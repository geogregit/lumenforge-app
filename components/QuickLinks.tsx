'use client'

import Link from 'next/link'
import { useMemo, useState, type ReactNode } from 'react'
import { business, isExternalLink, type BusinessApp } from '@/config/business'
import AppIcon from '@/components/AppIcon'

function AppTile({ app }: { app: BusinessApp }) {
  const external = isExternalLink(app.href)
  const className = 'group flex h-full gap-4 rounded-2xl border border-stone-200 bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:border-brand/30 hover:shadow-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand'
  const body = (
    <>
      <span className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-brand/10 text-brand">
        {app.logo ? <AppLogo app={app} /> : <AppIcon name={app.icon} />}
      </span>
      <span className="min-w-0">
        <span className="flex items-center gap-1.5">
          <span className="font-semibold text-ink">{app.name}</span>
          {external && (
            <svg className="h-3.5 w-3.5 shrink-0 text-stone-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" d="M7 17L17 7M9 7h8v8" />
            </svg>
          )}
        </span>
        <span className="mt-1 block text-sm leading-5 text-stone-600">{app.description}</span>
      </span>
    </>
  )

  if (external) {
    return (
      <a href={app.href} target="_blank" rel="noopener noreferrer" className={className} aria-label={`${app.name}, opens in a new tab`}>
        {body}
      </a>
    )
  }

  return (
    <Link href={app.href} className={className}>
      {body}
    </Link>
  )
}

function AppLogo({ app }: { app: BusinessApp }) {
  const [failed, setFailed] = useState(false)
  if (!app.logo || failed) return <AppIcon name={app.icon} />
  return <img src={app.logo} alt="" className="h-8 w-8 object-contain" onError={() => setFailed(true)} />
}

export default function QuickLinks() {
  const [search, setSearch] = useState('')
  const [categoryId, setCategoryId] = useState('all')
  const query = search.trim().toLowerCase()

  const visible = useMemo(() => {
    return business.apps.filter((app) => {
      const category = business.categories.find((item) => item.id === app.category)
      const haystack = `${app.name} ${app.description} ${category?.name ?? ''}`.toLowerCase()
      const matchesQuery = query.length === 0 || haystack.includes(query)
      const matchesCategory = categoryId === 'all' || app.category === categoryId
      return matchesQuery && matchesCategory
    })
  }, [categoryId, query])

  const groups = business.categories
    .map((category) => ({
      category,
      apps: visible.filter((app) => app.category === category.id),
    }))
    .filter((group) => group.apps.length > 0)

  const other = visible.filter((app) => !business.categories.some((category) => category.id === app.category))

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-8 sm:py-10">
      <header className="max-w-2xl">
        <p className="text-sm font-medium tracking-wide text-brand">{business.legalName}</p>
        <h1 className="mt-1 font-serif text-3xl font-semibold tracking-tight text-ink sm:text-4xl">Apps</h1>
        <p className="mt-2 text-base text-stone-600">{business.tagline}</p>
      </header>

      <div className="mt-6 flex flex-col gap-3">
        <label className="block max-w-xl">
          <span className="sr-only">Search apps</span>
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search by name or description"
            className="w-full rounded-xl border border-stone-300 bg-white px-4 py-3 text-ink shadow-sm outline-none placeholder:text-stone-400 focus:border-brand focus:ring-2 focus:ring-brand/20"
          />
        </label>
        <div className="flex gap-2 overflow-x-auto pb-1" role="group" aria-label="Filter by category">
          <FilterChip active={categoryId === 'all'} onClick={() => setCategoryId('all')}>
            All
          </FilterChip>
          {business.categories.map((category) => (
            <FilterChip key={category.id} active={categoryId === category.id} onClick={() => setCategoryId(category.id)}>
              {category.name}
            </FilterChip>
          ))}
        </div>
        <p className="text-sm text-stone-500">
          {visible.length === business.apps.length
            ? `${business.apps.length} apps`
            : `${visible.length} of ${business.apps.length} apps`}
        </p>
      </div>

      {visible.length === 0 ? (
        <p className="mt-10 rounded-2xl border border-dashed border-stone-300 bg-white px-6 py-10 text-center text-stone-600">
          No apps match that search. Try another word, or choose All.
        </p>
      ) : (
        <div className="mt-8 space-y-10">
          {groups.map((group) => (
            <section key={group.category.id} aria-labelledby={`category-${group.category.id}`}>
              <h2 id={`category-${group.category.id}`} className="text-lg font-semibold text-ink">
                {group.category.name}
              </h2>
              <p className="mt-1 text-sm text-stone-600">{group.category.description}</p>
              <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
                {group.apps.map((app) => (
                  <AppTile key={`${app.category}-${app.name}`} app={app} />
                ))}
              </div>
            </section>
          ))}
          {other.length > 0 && (
            <section aria-labelledby="category-other">
              <h2 id="category-other" className="text-lg font-semibold text-ink">Other</h2>
              <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
                {other.map((app) => (
                  <AppTile key={`${app.category}-${app.name}`} app={app} />
                ))}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  )
}

function FilterChip({ active, onClick, children }: { active: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`shrink-0 rounded-full px-3 py-1.5 text-sm font-medium transition ${
        active ? 'bg-brand text-brand-foreground' : 'border border-stone-300 bg-white text-stone-700 hover:border-brand/40'
      }`}
    >
      {children}
    </button>
  )
}
