/**
 * GET /api/auth/provider-status - how this account signs in
 *
 * The Supabase version read `user.identities` to work out whether an account was
 * OAuth-only, which decided whether the settings page offered "change password"
 * or "set a password".
 *
 * The answer is now derived from the columns we own: `encrypted_password` for
 * password sign-in and `google_sub` for Google. An account can have either, or both
 * once a Google user sets a password.
 */

export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from 'next/server'
import { queryOne } from '@/lib/db/pg'
import { validateAuth } from '@/lib/middleware/auth'
import { rateLimit, getRateLimitHeaders } from '@/lib/middleware/rate-limit'
import { logger } from '@/lib/middleware/logging'

export async function GET(request: NextRequest) {
  try {
    const rateLimitResult = await rateLimit(request, 'api')
    if (!rateLimitResult.allowed) {
      return NextResponse.json(
        { success: false, error: 'Too many requests' },
        { status: 429, headers: getRateLimitHeaders(rateLimitResult) }
      )
    }

    const authResult = await validateAuth(request)
    if (!authResult.success || !authResult.context) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: authResult.status || 401, headers: getRateLimitHeaders(rateLimitResult) }
      )
    }

    const row = await queryOne<{
      has_password: boolean
      has_google: boolean
      email_confirmed: boolean
    }>(
      `SELECT (encrypted_password IS NOT NULL) AS has_password,
              (google_sub IS NOT NULL)         AS has_google,
              (email_confirmed_at IS NOT NULL) AS email_confirmed
         FROM auth.users
        WHERE id = $1`,
      [authResult.context.userId]
    )

    const hasPassword = row?.has_password ?? false
    const hasGoogle = row?.has_google ?? false

    const providers = [hasGoogle ? 'google' : null, hasPassword ? 'email' : null].filter(
      (value): value is string => value !== null
    )

    return NextResponse.json(
      {
        success: true,
        data: {
          // Whichever they can actually use, preferring Google when both exist.
          provider: hasGoogle ? 'google' : 'email',
          providers,
          hasPassword,
          // Drives the settings page: an OAuth-only account is offered "Set a
          // password" rather than "Change password", because there is no current
          // password to verify.
          isOAuthOnly: hasGoogle && !hasPassword,
          hasEmailIdentity: hasPassword,
          emailVerified: row?.email_confirmed ?? false,
        },
      },
      { headers: getRateLimitHeaders(rateLimitResult) }
    )
  } catch (error) {
    logger.error('Provider status error', error)
    return NextResponse.json(
      { success: false, error: 'Failed to get provider status' },
      { status: 500 }
    )
  }
}
