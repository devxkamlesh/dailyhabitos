/**
 * GET /auth/expired: where pages send someone whose session has ended, for example because they logged this
 * device out from another one. The middleware cannot see that, so it would keep sending them from the login page
 * back to the app. This removes the dead cookie first.
 */

import { NextResponse, type NextRequest } from 'next/server'
import { safePath } from '@/lib/auth/safe-path'
import { validateSession } from '@/lib/auth/service'
import { clearSessionCookie, sessionCookieName } from '@/lib/auth/session'

export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
  const next = safePath(request.nextUrl.searchParams.get('next'))
  // A link here must not be a way to log somebody out.
  if (await validateSession(request.cookies.get(sessionCookieName())?.value)) return NextResponse.redirect(new URL(next, request.url))

  const login = new URL('/login', request.url)
  login.searchParams.set('redirect', next)
  const response = NextResponse.redirect(login)
  clearSessionCookie(response)
  return response
}
