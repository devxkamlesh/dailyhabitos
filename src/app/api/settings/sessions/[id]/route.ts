/** DELETE /api/settings/sessions/[id]: logs out one device. */

import { listSessions, revokeSession } from '@/lib/auth/service'
import { accountRoute, ok } from '@/lib/middleware/account-route'

export const DELETE = accountRoute({ limit: 'api' }, async ({ user, cookie, params }) => {
  await revokeSession(user.id, params.id)
  return ok({ sessions: await listSessions(user.id, cookie) })
})
