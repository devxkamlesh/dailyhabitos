/**
 * GET /auth/callback - Google redirects back here
 *
 * Replaces the Supabase version, which called `exchangeCodeForSession` and let
 * Supabase own the session. This exchanges the code with Google directly and issues
 * our own session cookie.
 *
 * The path is unchanged so the redirect URI already registered in Google Cloud
 * Console keeps working.
 *
 * Note: if you are reading this because an old tab hit this URL with a UUID-looking
 * `code`, that was a Supabase PKCE code, not a Google one. Those cannot be redeemed
 * any more and land on /login with an error.
 */

export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from 'next/server'
import {
  exchangeCode,
  googleConfig,
  OAUTH_RETURN_COOKIE,
  OAUTH_STATE_COOKIE,
  OAUTH_VERIFIER_COOKIE,
  statesMatch,
} from '@/lib/auth/google'
import { signInWithGoogle } from '@/lib/auth/service'
import { sessionCookieName, sessionCookieOptions } from '@/lib/auth/session'
import { clientIp } from '@/lib/auth/request'
import { logger } from '@/lib/middleware/logging'

/** Clears the three flow cookies. They are single-use whatever the outcome. */
function clearFlowCookies(response: NextResponse): NextResponse {
  for (const name of [OAUTH_STATE_COOKIE, OAUTH_VERIFIER_COOKIE, OAUTH_RETURN_COOKIE]) {
    response.cookies.set(name, '', { path: '/', maxAge: 0 })
  }
  return response
}

function fail(request: NextRequest, reason: string): NextResponse {
  const url = new URL('/login', request.url)
  url.searchParams.set('error', reason)
  return clearFlowCookies(NextResponse.redirect(url))
}

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams

  // The user pressed Cancel, or Google refused.
  const oauthError = params.get('error')
  if (oauthError) {
    return fail(request, oauthError === 'access_denied' ? 'google_cancelled' : 'google_failed')
  }

  const config = googleConfig()
  if (!config) return fail(request, 'google_unavailable')

  const code = params.get('code')
  if (!code) return fail(request, 'google_failed')

  // CSRF check. Without it, an attacker can feed a victim's browser their own
  // authorization code and have the victim silently signed into the attacker's
  // account.
  const stateCookie = request.cookies.get(OAUTH_STATE_COOKIE)?.value
  if (!statesMatch(params.get('state'), stateCookie)) {
    logger.error('Google callback state mismatch')
    return fail(request, 'google_state')
  }

  const codeVerifier = request.cookies.get(OAUTH_VERIFIER_COOKIE)?.value
  if (!codeVerifier) return fail(request, 'google_expired')

  try {
    const identity = await exchangeCode(config, code, codeVerifier)
    if (!identity) return fail(request, 'google_failed')

    const result = await signInWithGoogle({
      sub: identity.sub,
      email: identity.email,
      emailVerified: identity.emailVerified,
      name: identity.name,
      picture: identity.picture,
      userAgent: request.headers.get('user-agent'),
      ipAddress: clientIp(request),
    })

    if (!result.success || !result.data) {
      // Covers a banned account, an unverified Google address, and an email already
      // linked to a different Google account. Reported as one generic failure: the
      // distinctions would tell an attacker which addresses are registered.
      return fail(request, 'google_denied')
    }

    const returnTo = request.cookies.get(OAUTH_RETURN_COOKIE)?.value
    const destination =
      returnTo && returnTo.startsWith('/') && !returnTo.startsWith('//') ? returnTo : '/dashboard'

    const response = NextResponse.redirect(new URL(destination, request.url))

    response.cookies.set(
      sessionCookieName(),
      result.data.cookieValue,
      sessionCookieOptions(new Date(result.data.expiresAt))
    )

    return clearFlowCookies(response)
  } catch (error) {
    logger.error('Google callback failed', error)
    return fail(request, 'google_failed')
  }
}
