/**
 * POST /api/auth/reset-password/confirm - set a new password using a reset token
 *
 * Unauthenticated on purpose: the token from the email IS the credential. It is
 * single-use, expires in 30 minutes, and redeeming it destroys every existing
 * session for that account.
 */

export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { completePasswordReset } from '@/lib/auth/service'
import { sessionCookieName, sessionCookieOptions } from '@/lib/auth/session'
import { rateLimit, getRateLimitHeaders } from '@/lib/middleware/rate-limit'
import { logger } from '@/lib/middleware/logging'

const schema = z.object({
  token: z.string().min(20).max(200),
  password: z.string().min(10).max(200),
})

export async function POST(request: NextRequest) {
  try {
    const rateLimitResult = await rateLimit(request, 'auth')
    if (!rateLimitResult.allowed) {
      return NextResponse.json(
        { success: false, error: 'Too many attempts. Please try again later.' },
        { status: 429, headers: getRateLimitHeaders(rateLimitResult) }
      )
    }

    const body = await request.json().catch(() => null)
    const parsed = schema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: 'Choose a password of at least 10 characters.' },
        { status: 400 }
      )
    }

    const result = await completePasswordReset(parsed.data.token, parsed.data.password)

    if (!result.success) {
      if (result.error === 'weak_password') {
        return NextResponse.json(
          { success: false, error: 'Choose a password of at least 10 characters.' },
          { status: 400 }
        )
      }
      return NextResponse.json(
        { success: false, error: 'That reset link is invalid or has expired. Request a new one.' },
        { status: 400 }
      )
    }

    const response = NextResponse.json(
      { success: true, data: { message: 'Password updated. Sign in with your new password.' } },
      { headers: getRateLimitHeaders(rateLimitResult) }
    )

    // completePasswordReset deleted every session row, so the cookie in this
    // browser is now dead. Clear it so the UI does not show a half-signed-in state.
    response.cookies.set(sessionCookieName(), '', { ...sessionCookieOptions(), maxAge: 0 })

    return response
  } catch (error) {
    logger.error('Password reset confirm error', error)
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 })
  }
}
