/**
 * POST /api/auth/verify - confirm an email address from the emailed link
 *
 * Unauthenticated: the token is the credential, and people click these links in a
 * different browser from the one they signed up in.
 */

export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { completeEmailVerification } from '@/lib/auth/service'
import { rateLimit, getRateLimitHeaders } from '@/lib/middleware/rate-limit'
import { logger } from '@/lib/middleware/logging'

const schema = z.object({
  token: z.string().min(20).max(200),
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
      return NextResponse.json({ success: false, error: 'Invalid confirmation link.' }, { status: 400 })
    }

    const confirmed = await completeEmailVerification(parsed.data.token)
    if (!confirmed) {
      return NextResponse.json(
        { success: false, error: 'That link is invalid or has expired. Request a new one.' },
        { status: 400 }
      )
    }

    return NextResponse.json(
      { success: true, data: { message: 'Email confirmed.' } },
      { headers: getRateLimitHeaders(rateLimitResult) }
    )
  } catch (error) {
    logger.error('Email verification error', error)
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 })
  }
}
