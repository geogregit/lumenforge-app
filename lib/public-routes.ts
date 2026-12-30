const LEGAL_PATHS = ['/privacy', '/terms', '/sms-consent']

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

/** Routes that render for a signed-out visitor. Login stays public, including its subpaths. */
export function isPublicPath(pathname: string) {
  const path = normalizePathname(pathname)
  return path === '/login' || path.startsWith('/login/') || isLegalPublicPath(path) || isHealthPath(path)
}
