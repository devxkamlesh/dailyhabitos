/** /api/settings/sessions: GET lists the devices that are logged in, DELETE logs out all but this one. */

import { listSessions, signOutEverywhereElse } from '@/lib/auth/service'
import { accountRoute, ok } from '@/lib/middleware/account-route'

export const dynamic = 'force-dynamic'

export const GET = accountRoute({ limit: 'api' }, async ({ user, cookie }) => ok({ sessions: await listSessions(user.id, cookie) }))

export const DELETE = accountRoute({ limit: 'api' }, async ({ user, cookie }) => {
  await signOutEverywhereElse(user.id, cookie)
  return ok({ sessions: await listSessions(user.id, cookie) })
})
