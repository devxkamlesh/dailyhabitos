/**
 * GET /api/settings/sessions - the signed-in user's active sessions
 *
 * Supabase Auth exposed no way to enumerate a user's sessions, so this route used
 * to fabricate a single row labelled "Current device". Sessions are now rows in
 * auth.session, so the list is real: one entry per signed-in browser, with the
 * user agent and address recorded at sign-in.
 */

export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from 'next/server'
import { listSessions } from '@/lib/auth/service'
import { sessionCookieName } from '@/lib/auth/session'
import { validateAuth } from '@/lib/middleware/auth'
import { logger } from '@/lib/middleware/logging'

export async function GET(request: NextRequest) {
  try {
    const authResult = await validateAuth(request)
    if (!authResult.success || !authResult.context) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: authResult.status || 401 }
      )
    }

    const sessions = await listSessions(
      authResult.context.userId,
      request.cookies.get(sessionCookieName())?.value
    )

    return NextResponse.json(
      { success: true, data: { sessions } },
      { headers: { 'Cache-Control': 'no-store' } }
    )
  } catch (error) {
    logger.error('Session fetch error', error)
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 })
  }
}
