/** What the login page says for each `?error=` that Google login can come back with. */
export const OAUTH_ERRORS: Record<string, string> = {
  google_cancelled: 'Google login was cancelled.',
  google_denied: 'That Google account cannot be used here. Try your password.',
  google_expired: 'That took too long. Try again.',
  google_state: 'That login could not be checked. Try again from this page.',
  google_unavailable: 'Google login is not set up on this server.',
  google_failed: 'Google login did not work. Try again, or use your password.',
  rate_limited: 'Too many tries. Wait a few minutes and try again.',
  service_unavailable: 'Logging in is not possible right now. Try again in a moment.',
}
