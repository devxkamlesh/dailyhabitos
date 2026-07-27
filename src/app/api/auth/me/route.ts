/**
 * GET /api/auth/me - the current user, or null
 *
 * Answers 200 with `data: null` when signed out rather than 401: the client uses
 * this to decide what to render, and "not signed in" is a normal state, not an
 * error worth logging.
 */

export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from 'next/server'
import { validateSession } from '@/lib/auth/service'
import { sessionCookieName } from '@/lib/auth/session'
import { isDatabaseConfigured } from '@/lib/db/pg'
import { logger } from '@/lib/middleware/logging'

export async function GET(request: NextRequest) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { success: false, error: 'Database not configured' },
      { status: 503, headers: { 'Cache-Control': 'no-store' } }
    )
  }

  try {
    const user = await validateSession(request.cookies.get(sessionCookieName())?.value)

    return NextResponse.json(
      { success: true, data: user },
      { headers: { 'Cache-Control': 'no-store' } }
    )
  } catch (error) {
    logger.error('Session lookup error', error)
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 })
  }
}
