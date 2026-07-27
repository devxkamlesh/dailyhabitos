/**
 * Session access for server components and layouts.
 *
 * Route handlers get a NextRequest and use `validateAuth`. Server components do
 * not, so they read the cookie through next/headers instead. Same underlying
 * check either way: `validateSession` verifies the signature and the session row.
 */

import { cookies } from 'next/headers'
import { validateSession, type SessionUser } from './service'
import { sessionCookieName } from './session'

/** The signed-in user, or null. Never throws on a missing or malformed cookie. */
export async function getCurrentUser(): Promise<SessionUser | null> {
  const cookieStore = await cookies()
  return validateSession(cookieStore.get(sessionCookieName())?.value)
}

export type { SessionUser }
