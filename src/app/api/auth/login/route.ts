/**
 * POST /api/auth/login - sign in (self-hosted, no Supabase)
 */

export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { signIn } from '@/lib/auth/service'
import { sessionCookieName, sessionCookieOptions } from '@/lib/auth/session'
import { clientIp } from '@/lib/auth/request'
import { rateLimit, getRateLimitHeaders } from '@/lib/middleware/rate-limit'
import { logger, generateRequestId } from '@/lib/middleware/logging'

const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email().max(320),
  password: z.string().min(1).max(200),
})

export async function POST(request: NextRequest) {
  const requestId = generateRequestId()

  try {
    const rateLimitResult = await rateLimit(request, 'auth')
    if (!rateLimitResult.allowed) {
      return NextResponse.json({ success: false, error: 'Too many attempts. Try again shortly.' }, { status: 429, headers: getRateLimitHeaders(rateLimitResult) })
    }

    const body = await request.json().catch(() => null)
    const parsed = loginSchema.safeParse(body)
    if (!parsed.success) {
      // Same message as a wrong password, so a malformed request cannot be used
      // to distinguish "no such account" from "bad input".
      return NextResponse.json({ success: false, error: 'Incorrect email or password' }, { status: 401 })
    }

    logger.request(request, requestId)

    const result = await signIn({
      email: parsed.data.email,
      password: parsed.data.password,
      userAgent: request.headers.get('user-agent'),
      ipAddress: clientIp(request),
    })

    if (!result.success || !result.data) {
      if (result.error === 'account_locked') {
        return NextResponse.json(
          {
            success: false,
            error: 'Too many failed attempts. This account is locked for a few minutes.',
            retryAfter: result.retryAfter,
          },
          { status: 423 }
        )
      }
      return NextResponse.json({ success: false, error: 'Incorrect email or password' }, { status: 401 })
    }

    const response = NextResponse.json(
      { success: true, data: { user: result.data.user } },
      { headers: getRateLimitHeaders(rateLimitResult) }
    )

    response.cookies.set(
      sessionCookieName(),
      result.data.cookieValue,
      sessionCookieOptions(new Date(result.data.expiresAt))
    )

    return response
  } catch (error) {
    logger.error('Login error', error)
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 })
  }
}
