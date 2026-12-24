/** Who is logged in, for pages and layouts. Route handlers use `accountRoute` or `validateAuth` instead. */

import { cache } from 'react'
import { cookies } from 'next/headers'
import { validateSession, type SessionUser } from './service'
import { sessionCookieName } from './session'

/** Asked once for each page load, however many parts of the page need it. */
export const getCurrentUser = cache(async (): Promise<SessionUser | null> =>
  validateSession((await cookies()).get(sessionCookieName())?.value)
)

export type { SessionUser }
