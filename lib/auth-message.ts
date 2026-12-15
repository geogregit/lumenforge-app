export function friendlyAuthError(error: { message?: string } | null | undefined, caught?: unknown) {
  const raw = caught instanceof Error ? caught.message : caught ? String(caught) : error?.message || ''
  const text = raw.toLowerCase()
  if (
    text.includes('load failed') ||
    text.includes('failed to fetch') ||
    text.includes('network') ||
    text.includes('fetch') ||
    text.includes('enotfound') ||
    text.includes('econnrefused')
  ) {
    return 'We could not reach the sign-in service. Check your connection. If this keeps happening, the business service may be paused and needs to be started by the owner.'
  }
  if (text.includes('invalid login') || text.includes('invalid credentials')) {
    return 'That email and password do not match. Try again, or create an account.'
  }
  if (text.includes('already registered') || text.includes('already been registered')) {
    return 'An account with that email already exists. Sign in instead.'
  }
  if (text.includes('password') && text.includes('least')) {
    return 'Use a password with at least 6 characters.'
  }
  if (text.includes('email not confirmed')) {
    return 'Check your email and confirm the account, then sign in.'
  }
  if (!raw) return 'Something went wrong. Please try again.'
  return raw
}
