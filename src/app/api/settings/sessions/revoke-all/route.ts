/**
 * POST /api/settings/sessions/revoke-all - sign out every other device
 *
 * Keeps the calling browser signed in. Signing the user out of the device they
 * are currently using would make the button feel like a bug, and they can use
 * Log out for that.
 */

export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from 'next/server'
import { signOutEverywhereElse } from '@/lib/auth/service'
import { sessionCookieName } from '@/lib/auth/session'
import { assertSameOrigin } from '@/lib/auth/request'
import { validateAuth } from '@/lib/middleware/auth'
import { rateLimit, getRateLimitHeaders } from '@/lib/middleware/rate-limit'
import { logger } from '@/lib/middleware/logging'

export async function POST(request: NextRequest) {
  try {
    const rateLimitResult = await rateLimit(request, 'api')
    if (!rateLimitResult.allowed) {
      return NextResponse.json(
        { success: false, error: 'Too many requests' },
        { status: 429, headers: getRateLimitHeaders(rateLimitResult) }
      )
    }

    if (assertSameOrigin(request)) {
      return NextResponse.json({ success: false, error: 'Request rejected' }, { status: 403 })
    }

    const authResult = await validateAuth(request)
    if (!authResult.success || !authResult.context) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: authResult.status || 401 }
      )
    }

    await signOutEverywhereElse(
      authResult.context.userId,
      request.cookies.get(sessionCookieName())?.value
    )

    return NextResponse.json(
      { success: true, data: { message: 'All other devices have been signed out.' } },
      { headers: getRateLimitHeaders(rateLimitResult) }
    )
  } catch (error) {
    logger.error('Session revoke-all error', error)
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 })
  }
}
