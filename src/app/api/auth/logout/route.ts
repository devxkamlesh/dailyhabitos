/**
 * POST /api/auth/logout - end the current session
 */

export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from 'next/server'
import { signOut } from '@/lib/auth/service'
import { sessionCookieName, sessionCookieOptions } from '@/lib/auth/session'
import { logger } from '@/lib/middleware/logging'

export async function POST(request: NextRequest) {
  try {
    const cookieValue = request.cookies.get(sessionCookieName())?.value

    // Deletes the server-side row as well as the cookie, so the token is dead
    // even if a copy of it was captured.
    await signOut(cookieValue)

    const response = NextResponse.json({ success: true, data: null })
    response.cookies.set(sessionCookieName(), '', { ...sessionCookieOptions(), maxAge: 0 })
    return response
  } catch (error) {
    logger.error('Logout error', error)

    // Even on failure, clear the cookie: leaving the user apparently signed in
    // after they clicked sign out is the worse outcome.
    const response = NextResponse.json({ success: true, data: null })
    response.cookies.set(sessionCookieName(), '', { ...sessionCookieOptions(), maxAge: 0 })
    return response
  }
}
