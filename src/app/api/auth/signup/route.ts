/**
 * POST /api/auth/signup - create an account (self-hosted, no Supabase)
 */

export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { issueEmailVerification, signUp } from '@/lib/auth/service'
import { sendVerificationEmail } from '@/lib/auth/email'
import { sessionCookieName, sessionCookieOptions } from '@/lib/auth/session'
import { rateLimit, getRateLimitHeaders } from '@/lib/middleware/rate-limit'
import { logger, generateRequestId } from '@/lib/middleware/logging'
import { clientIp } from '@/lib/auth/request'

const signupSchema = z.object({
  email: z.string().trim().toLowerCase().email().max(320),
  // Length floor rather than composition rules, per current NIST guidance:
  // length beats forced symbols. The ceiling exists so a megabyte of input
  // cannot be used to burn scrypt time.
  password: z.string().min(10).max(200),
  fullName: z.string().trim().min(1).max(100),
})

export async function POST(request: NextRequest) {
  const requestId = generateRequestId()

  try {
    const rateLimitResult = await rateLimit(request, 'auth')
    if (!rateLimitResult.allowed) {
      return NextResponse.json({ success: false, error: 'Too many requests' }, { status: 429, headers: getRateLimitHeaders(rateLimitResult) })
    }

    const body = await request.json().catch(() => null)
    const parsed = signupSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: 'Enter a valid email and a password of at least 10 characters' },
        { status: 400 }
      )
    }

    logger.request(request, requestId)

    const result = await signUp({
      email: parsed.data.email,
      password: parsed.data.password,
      fullName: parsed.data.fullName,
      userAgent: request.headers.get('user-agent'),
      ipAddress: clientIp(request),
    })

    if (!result.success || !result.data) {
      // Deliberately vague: registration must not become an oracle for which
      // addresses already have accounts.
      if (result.error === 'email_taken') {
        return NextResponse.json(
          { success: false, error: 'That email cannot be used. Try signing in instead.' },
          { status: 409 }
        )
      }
      if (result.error === 'weak_password') {
        return NextResponse.json({ success: false, error: 'Password must be at least 10 characters' }, { status: 400 })
      }
      return NextResponse.json({ success: false, error: 'Could not create the account' }, { status: 400 })
    }

    // Confirmation email is best-effort. The account exists and the user is signed
    // in either way: blocking signup on an email provider outage would be a worse
    // trade than an unconfirmed address, which they can re-trigger from settings.
    try {
      const verification = await issueEmailVerification(result.data.user.id)
      if (verification) {
        await sendVerificationEmail(verification.email, verification.token)
      }
    } catch (error) {
      logger.error('Verification email failed after signup', error)
    }

    const response = NextResponse.json(
      { success: true, data: { user: result.data.user } },
      { status: 201, headers: getRateLimitHeaders(rateLimitResult) }
    )

    response.cookies.set(
      sessionCookieName(),
      result.data.cookieValue,
      sessionCookieOptions(new Date(result.data.expiresAt))
    )

    return response
  } catch (error) {
    logger.error('Signup error', error)
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 })
  }
}
