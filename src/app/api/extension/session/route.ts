/**
 * GET /api/extension/session - tell the browser extension whether it is signed in
 *
 * This used to hand back a Supabase `access_token` for the extension to replay as
 * a bearer token. There is no equivalent to hand out now, and that is deliberate:
 * the session lives in an httpOnly cookie precisely so that no script can read it.
 *
 * The extension does not need it. A fetch from an extension with host permission
 * for this origin carries the cookie automatically, so it can call the API
 * directly; this endpoint only answers "is there a session, and when does it
 * expire" so the extension can show the right state.
 */

export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from 'next/server'
import { validateSession } from '@/lib/auth/service'
import { sessionCookieName } from '@/lib/auth/session'
import { logger } from '@/lib/middleware/logging'

export async function GET(request: NextRequest) {
  try {
    const user = await validateSession(request.cookies.get(sessionCookieName())?.value)

    if (!user) {
      return NextResponse.json({ session: null }, { headers: { 'Cache-Control': 'no-store' } })
    }

    return NextResponse.json(
      {
        session: {
          authenticated: true,
          user: { id: user.id, email: user.email },
        },
      },
      { headers: { 'Cache-Control': 'no-store' } }
    )
  } catch (error) {
    logger.error('Extension session error', error)
    return NextResponse.json({ session: null })
  }
}
