/**
 * POST /api/auth/verify/resend - re-send the confirmation email
 *
 * Authenticated, and the address comes from the session rather than the request
 * body. Taking it from the body would let a signed-in user make this server mail
 * anybody they liked.
 */

export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from 'next/server'
import { issueEmailVerification } from '@/lib/auth/service'
import { sendVerificationEmail } from '@/lib/auth/email'
import { validateAuth } from '@/lib/middleware/auth'
import { rateLimit, getRateLimitHeaders } from '@/lib/middleware/rate-limit'
import { logger } from '@/lib/middleware/logging'

export async function POST(request: NextRequest) {
  try {
    const rateLimitResult = await rateLimit(request, 'sensitive')
    if (!rateLimitResult.allowed) {
      return NextResponse.json(
        { success: false, error: 'Too many requests. Please try again later.' },
        { status: 429, headers: getRateLimitHeaders(rateLimitResult) }
      )
    }

    const authResult = await validateAuth(request)
    if (!authResult.success || !authResult.context) {
      return NextResponse.json(
        { success: false, error: 'Not authenticated' },
        { status: authResult.status || 401 }
      )
    }

    const issued = await issueEmailVerification(authResult.context.userId)

    // Null means the address is already confirmed. Reported as success so the UI
    // does not show an error for a state the user wanted anyway.
    if (issued) {
      await sendVerificationEmail(issued.email, issued.token)
    }

    return NextResponse.json(
      {
        success: true,
        data: {
          message: issued
            ? 'Confirmation email sent. Check your inbox.'
            : 'Your email is already confirmed.',
        },
      },
      { headers: getRateLimitHeaders(rateLimitResult) }
    )
  } catch (error) {
    logger.error('Resend verification error', error)
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 })
  }
}
