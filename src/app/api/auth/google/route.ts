/**
 * GET /api/auth/google - start Google sign-in
 *
 * Redirects to Google's consent screen. The CSRF state and the PKCE verifier are
 * stashed in short-lived httpOnly cookies rather than a server-side store, so this
 * works across restarts and multiple instances without shared state.
 *
 * SameSite must be Lax here, not Strict: Google sends the user back with a
 * top-level GET navigation, and Strict would withhold the cookies on that request,
 * making every sign-in fail state validation.
 */

export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from 'next/server'
import {
  buildAuthorizationUrl,
  googleConfig,
  OAUTH_RETURN_COOKIE,
  OAUTH_STATE_COOKIE,
  OAUTH_TTL_SECONDS,
  OAUTH_TIME_ZONE_COOKIE,
  OAUTH_VERIFIER_COOKIE,
} from '@/lib/auth/google'
import { safePath } from '@/lib/auth/safe-path'
import { rateLimit } from '@/lib/middleware/rate-limit'
import { isTimeZone } from '@/lib/habits/day'
import { logger } from '@/lib/middleware/logging'

export async function GET(request: NextRequest) {
  try {
    const rateLimitResult = await rateLimit(request, 'auth')
    if (!rateLimitResult.allowed) {
      return NextResponse.redirect(new URL('/login?error=rate_limited', request.url))
    }

    const config = googleConfig()
    if (!config) {
      logger.error('Google sign-in requested but NEXT_PUBLIC_GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET are not set')
      return NextResponse.redirect(new URL('/login?error=google_unavailable', request.url))
    }

    const { url, state, codeVerifier } = buildAuthorizationUrl(config)

    const response = NextResponse.redirect(url)

    const options = {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax' as const,
      path: '/',
      maxAge: OAUTH_TTL_SECONDS,
    }

    response.cookies.set(OAUTH_STATE_COOKIE, state, options)
    response.cookies.set(OAUTH_VERIFIER_COOKIE, codeVerifier, options)

    const params = request.nextUrl.searchParams
    response.cookies.set(OAUTH_RETURN_COOKIE, safePath(params.get('redirect')), options)
    // Google does not say where someone is, so their browser's time zone waits here for the way back.
    const timeZone = params.get('timeZone')
    if (timeZone && isTimeZone(timeZone)) response.cookies.set(OAUTH_TIME_ZONE_COOKIE, timeZone, options)

    return response
  } catch (error) {
    logger.error('Google sign-in start failed', error)
    return NextResponse.redirect(new URL('/login?error=google_failed', request.url))
  }
}
