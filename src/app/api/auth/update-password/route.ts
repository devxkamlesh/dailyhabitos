/**
 * POST /api/auth/update-password - change password while signed in
 *
 * Requires the current password. The old Supabase version did not: it accepted a
 * session and a new password, so anyone who reached an unlocked browser could
 * take the account over permanently.
 *
 * On success every OTHER session is revoked and this one is re-issued, which is
 * how a password change evicts a device you no longer control.
 */

export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { changePassword, signOutEverywhereElse } from '@/lib/auth/service'
import { sessionCookieName } from '@/lib/auth/session'
import { validateAuth } from '@/lib/middleware/auth'
import { assertSameOrigin } from '@/lib/auth/request'
import { rateLimit, getRateLimitHeaders } from '@/lib/middleware/rate-limit'
import { logger } from '@/lib/middleware/logging'

const schema = z.object({
  // No minimum length: a Google-only account has no current password, and
  // changePassword decides whether one is required by looking at the stored hash
  // rather than trusting the request.
  currentPassword: z.string().max(200),
  password: z.string().min(10).max(200),
})

export async function POST(request: NextRequest) {
  try {
    const rateLimitResult = await rateLimit(request, 'auth')
    if (!rateLimitResult.allowed) {
      return NextResponse.json(
        { success: false, error: 'Too many requests' },
        { status: 429, headers: getRateLimitHeaders(rateLimitResult) }
      )
    }

    const originError = assertSameOrigin(request)
    if (originError) {
      return NextResponse.json({ success: false, error: 'Request rejected' }, { status: 403 })
    }

    const authResult = await validateAuth(request)
    if (!authResult.success || !authResult.context) {
      return NextResponse.json(
        { success: false, error: 'Not authenticated' },
        { status: authResult.status || 401 }
      )
    }

    const body = await request.json().catch(() => null)
    const parsed = schema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: 'New password must be at least 10 characters.' },
        { status: 400 }
      )
    }

    const userId = authResult.context.userId
    const result = await changePassword(userId, parsed.data.currentPassword, parsed.data.password)

    if (!result.success) {
      if (result.error === 'weak_password') {
        return NextResponse.json(
          { success: false, error: 'New password must be at least 10 characters.' },
          { status: 400 }
        )
      }
      return NextResponse.json(
        { success: false, error: 'Your current password is not correct.' },
        { status: 400 }
      )
    }

    // Keep this browser signed in, drop everything else.
    await signOutEverywhereElse(userId, request.cookies.get(sessionCookieName())?.value)

    return NextResponse.json(
      {
        success: true,
        data: { message: 'Password updated. Other devices have been signed out.' },
      },
      { headers: getRateLimitHeaders(rateLimitResult) }
    )
  } catch (error) {
    logger.error('Update password error', error)
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 })
  }
}
