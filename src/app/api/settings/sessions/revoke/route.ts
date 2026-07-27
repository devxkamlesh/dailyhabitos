/**
 * POST /api/settings/sessions/revoke - sign one device out
 *
 * Previously returned a 400 explaining that Supabase could not do this. Opaque
 * server-side sessions can: revoking is deleting the row, and the next request
 * from that device fails its database lookup even though its cookie signature is
 * still valid.
 */

export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { revokeSession } from '@/lib/auth/service'
import { assertSameOrigin } from '@/lib/auth/request'
import { validateAuth } from '@/lib/middleware/auth'
import { rateLimit, getRateLimitHeaders } from '@/lib/middleware/rate-limit'
import { logger } from '@/lib/middleware/logging'

const schema = z.object({
  // sha256 hex of the session token.
  sessionId: z.string().regex(/^[a-f0-9]{64}$/, 'Invalid session id'),
})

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

    const body = await request.json().catch(() => null)
    const parsed = schema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json({ success: false, error: 'Session ID is required' }, { status: 400 })
    }

    // revokeSession scopes the DELETE by user_id, so a guessed id belonging to
    // another account simply matches nothing.
    const revoked = await revokeSession(authResult.context.userId, parsed.data.sessionId)

    if (!revoked) {
      return NextResponse.json(
        { success: false, error: 'That session no longer exists.' },
        { status: 404 }
      )
    }

    return NextResponse.json(
      { success: true, data: { message: 'Session signed out.' } },
      { headers: getRateLimitHeaders(rateLimitResult) }
    )
  } catch (error) {
    logger.error('Session revoke error', error)
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 })
  }
}
