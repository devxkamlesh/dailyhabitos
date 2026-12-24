/** POST /api/auth/logout: ends this session, on the server as well as in the browser. */

import { signOut } from '@/lib/auth/service'
import { clearSessionCookie } from '@/lib/auth/session'
import { ok, publicRoute } from '@/lib/middleware/account-route'

export const dynamic = 'force-dynamic'

export const POST = publicRoute({ limit: 'api' }, async ({ cookie }) => {
  // The browser forgets the session even when the database cannot be reached.
  await signOut(cookie).catch((error) => console.error('Logout could not reach the database', error))
  const response = ok(null)
  clearSessionCookie(response)
  return response
})
