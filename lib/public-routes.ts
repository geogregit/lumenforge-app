const LEGAL_PATHS = ['/privacy', '/terms', '/sms-consent']

const ALLAY_PUBLIC_PATHS = [
  '/api/health',
  '/api/tts',
  '/api/allay/help',
  '/api/realtime/session',
  '/api/realtime/call',
  '/allay-wake-worklet.js',
]

const STUDY_PUBLIC_PATHS = ['/apps/study', '/api/study/plan', '/api/study/narrate']

function normalizePathname(pathname: string) {
  const path = pathname.split('?')[0] || '/'
  if (path.length > 1 && path.endsWith('/')) return path.slice(0, -1)
  return path
}

/** Privacy, terms, and SMS consent stay reachable with no sign-in. */
export function isLegalPublicPath(pathname: string) {
  return LEGAL_PATHS.includes(normalizePathname(pathname))
}

/** Health is public so a host can see whether the OpenAI voice key is set. */
export function isHealthPath(pathname: string) {
  return normalizePathname(pathname) === '/api/health'
}

/** Allay voice, hearing, help, and the wake worklet stay reachable when signed out. */
export function isAllayPublicPath(pathname: string) {
  return ALLAY_PUBLIC_PATHS.includes(normalizePathname(pathname))
}

/** The public App Store is browse-only and does not require a sign-in. */
export function isAppStorePath(pathname: string) {
  return normalizePathname(pathname) === '/apps'
}

/** The public study page and its two paid endpoints stay reachable with no sign-in. */
export function isStudyPublicPath(pathname: string) {
  return STUDY_PUBLIC_PATHS.includes(normalizePathname(pathname))
}

/** App Store and study pages keep Allay quiet: no greeting voice load, wake word, or Hey Allay pill. */
export function isQuietAllayPath(pathname: string) {
  const path = normalizePathname(pathname)
  return path === '/apps' || path === '/apps/study'
}

/** Routes that render for a signed-out visitor. Login stays public, including its subpaths. */
export function isPublicPath(pathname: string) {
  const path = normalizePathname(pathname)
  return path === '/login' || path.startsWith('/login/') || isLegalPublicPath(path) || isAllayPublicPath(path) || isAppStorePath(path) || isStudyPublicPath(path)
}

/** The homepage is the public landing page when signed out, and the dashboard when signed in. */
export function isHomePath(pathname: string) {
  return normalizePathname(pathname) === '/'
}

/** Paths a signed-out visitor may open. `/` is included so the public homepage can render. */
export function allowsSignedOut(pathname: string) {
  return isPublicPath(pathname) || isHomePath(pathname)
}
