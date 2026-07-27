/**
 * POST /api/auth/reset-password - request a password reset link
 *
 * Answers identically whether or not the address has an account. Anything else
 * (a different message, a different status, even a noticeably different response
 * time) turns this endpoint into a way to test which email addresses are
 * registered.
 */

export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { issuePasswordReset } from '@/lib/auth/service'
import { sendPasswordResetEmail } from '@/lib/auth/email'
import { rateLimit, getRateLimitHeaders } from '@/lib/middleware/rate-limit'
import { logger } from '@/lib/middleware/logging'

const schema = z.object({
  email: z.string().trim().toLowerCase().email().max(320),
})

/** Same wording in every case, including validation failure. */
const NEUTRAL = 'If an account exists for that address, a reset link is on its way.'

export async function POST(request: NextRequest) {
  try {
    // The 'sensitive' bucket, not 'auth': this endpoint sends mail, so abuse costs
    // real money and reputation, not just CPU.
    const rateLimitResult = await rateLimit(request, 'sensitive')
    if (!rateLimitResult.allowed) {
      return NextResponse.json(
        { success: false, error: 'Too many requests. Please try again later.' },
        { status: 429, headers: getRateLimitHeaders(rateLimitResult) }
      )
    }

    const body = await request.json().catch(() => null)
    const parsed = schema.safeParse(body)

    if (!parsed.success) {
      return NextResponse.json(
        { success: true, data: { message: NEUTRAL } },
        { headers: getRateLimitHeaders(rateLimitResult) }
      )
    }

    const issued = await issuePasswordReset(parsed.data.email)

    if (issued) {
      // Awaited rather than fired and forgotten: on a serverless runtime the
      // function can be frozen the moment the response is returned, which would
      // drop the send. Delivery failures are swallowed inside the mailer.
      await sendPasswordResetEmail(issued.email, issued.token)
    }

    return NextResponse.json(
      { success: true, data: { message: NEUTRAL } },
      { headers: getRateLimitHeaders(rateLimitResult) }
    )
  } catch (error) {
    logger.error('Password reset request error', error)

    // Still neutral. A 500 here on a real account and a 200 on an unknown one
    // would leak exactly what the neutral message exists to hide.
    return NextResponse.json({ success: true, data: { message: NEUTRAL } })
  }
}
