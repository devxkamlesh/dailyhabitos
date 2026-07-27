/**
 * Human wording for the `?error=` codes /auth/callback and /api/auth/google
 * redirect back with.
 *
 * The codes are deliberately coarse. `google_denied` covers a banned account, an
 * unverified Google address, and an email already linked to a different Google
 * account, because spelling those apart would tell an attacker which addresses are
 * registered and how.
 */
export const OAUTH_ERRORS: Record<string, string> = {
  google_cancelled: 'Google sign-in was cancelled.',
  google_denied: 'That Google account cannot be used to sign in here.',
  google_expired: 'That sign-in attempt timed out. Please try again.',
  google_state: 'Sign-in could not be verified. Please try again from this page.',
  google_unavailable: 'Google sign-in is not configured on this server.',
  google_failed: 'Google sign-in failed. Please try again or use your password.',
  rate_limited: 'Too many attempts. Please wait a few minutes and try again.',
  service_unavailable: 'Sign-in is temporarily unavailable. Please try again shortly.',
}
