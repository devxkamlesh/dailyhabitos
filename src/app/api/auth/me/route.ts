/** GET /api/auth/me: the logged-in person, or null. Being logged out is not an error. */

import { validateSession } from '@/lib/auth/service'
import { renewSessionCookie, setSessionCookie } from '@/lib/auth/session'
import { isDatabaseConfigured } from '@/lib/db/pg'
import { ok, problem, publicRoute } from '@/lib/middleware/account-route'

export const dynamic = 'force-dynamic'

export const GET = publicRoute({ limit: 'api' }, async ({ cookie }) => {
  if (!isDatabaseConfigured()) return problem('Accounts are not set up on this server yet.', 503)
  const user = await validateSession(cookie)
  const response = ok(user)
  // Every page load asks this, so it is where a session in daily use gets its 30 days back.
  const renewed = user && cookie ? renewSessionCookie(cookie) : null
  if (renewed) setSessionCookie(response, renewed)
  return response
})
