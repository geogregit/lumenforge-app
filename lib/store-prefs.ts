import { STORE_APPS, STORE_FAVORITES_KEY, STORE_RECENT_KEY, STORE_THEME_KEY, type StoreApp, type StoreTab } from './app-store.ts'

export type StoreTheme = 'bright' | 'dark'

type StorageLike = Pick<Storage, 'getItem' | 'setItem'>

function readJson(storage: StorageLike | null, key: string): unknown {
  if (!storage) return null
  try {
    const raw = storage.getItem(key)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

export function readStoreTheme(storage: StorageLike | null = typeof localStorage === 'undefined' ? null : localStorage): StoreTheme {
  const value = storage?.getItem(STORE_THEME_KEY)
  return value === 'dark' ? 'dark' : 'bright'
}

export function writeStoreTheme(theme: StoreTheme, storage: StorageLike | null = typeof localStorage === 'undefined' ? null : localStorage) {
  storage?.setItem(STORE_THEME_KEY, theme)
  if (typeof document !== 'undefined') document.documentElement.setAttribute('data-store-theme', theme)
}

export function readSlugList(key: string, storage: StorageLike | null = typeof localStorage === 'undefined' ? null : localStorage): string[] {
  const value = readJson(storage, key)
  if (!Array.isArray(value)) return []
  const known = new Set(STORE_APPS.map((app) => app.slug))
  return value.filter((item): item is string => typeof item === 'string' && known.has(item))
}

export function readFavorites(storage?: StorageLike | null) {
  return readSlugList(STORE_FAVORITES_KEY, storage)
}

export function readRecent(storage?: StorageLike | null) {
  return readSlugList(STORE_RECENT_KEY, storage)
}

export function toggleFavorite(slug: string, storage: StorageLike | null = typeof localStorage === 'undefined' ? null : localStorage) {
  const current = readFavorites(storage)
  const next = current.includes(slug) ? current.filter((item) => item !== slug) : [slug, ...current]
  storage?.setItem(STORE_FAVORITES_KEY, JSON.stringify(next))
  return next
}

export function rememberRecent(slug: string, storage: StorageLike | null = typeof localStorage === 'undefined' ? null : localStorage) {
  const next = [slug, ...readRecent(storage).filter((item) => item !== slug)].slice(0, 6)
  storage?.setItem(STORE_RECENT_KEY, JSON.stringify(next))
  return next
}

export function appsForSlugs(slugs: string[]) {
  return slugs.map((slug) => STORE_APPS.find((app) => app.slug === slug)).filter((app): app is StoreApp => Boolean(app))
}

export function filterStoreApps(query: string, tab: StoreTab, apps: StoreApp[] = STORE_APPS) {
  const needle = query.trim().toLowerCase()
  return apps.filter((app) => {
    if (!needle && tab !== 'Home' && app.topic !== tab) return false
    if (!needle) return true
    const haystack = [app.name, app.tagline, app.description, app.category, app.topic, ...(app.whatItDoes ?? [])].filter(Boolean).join(' ').toLowerCase()
    return haystack.includes(needle)
  })
}

export const STORE_THEME_BOOTSTRAP = `(function(){try{var t=localStorage.getItem(${JSON.stringify(STORE_THEME_KEY)});document.documentElement.setAttribute('data-store-theme',t==='dark'?'dark':'bright');}catch(e){document.documentElement.setAttribute('data-store-theme','bright');}})();`
