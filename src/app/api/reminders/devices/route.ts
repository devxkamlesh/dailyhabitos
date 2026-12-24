import { z } from 'zod'
import { sessionIdOf } from '@/lib/auth/service'
import { accountRoute, ok, problem } from '@/lib/middleware/account-route'
import { isPushService, pushKey } from '@/lib/reminders/push'
import { addDevice, removeDevice } from '@/lib/reminders/store'

export const dynamic = 'force-dynamic'

/** The key this browser needs before it can agree to notifications. Null when they are not set up on this server. */
export const GET = accountRoute({ limit: 'api' }, async () => ok({ key: pushKey() }))

const endpoint = z.string().max(2000).refine(isPushService)
const device = z.object({ endpoint, p256dh: z.string().regex(/^[\w-]{80,100}={0,2}$/), auth: z.string().regex(/^[\w-]{16,40}={0,2}$/) })

/** Sends reminders to this browser from now on, until it logs out. */
export const POST = accountRoute({ limit: 'api', body: device, bodyError: 'This browser cannot get reminders from Habitos.' }, async ({ user, body, cookie, request }) => {
  const session = sessionIdOf(cookie)
  if (!session) return problem('You are logged out. Log in and try again.', 401)
  await addDevice(user.id, session, body, request.headers.get('user-agent'))
  return ok({ added: true })
})

export const DELETE = accountRoute({ limit: 'api', body: z.object({ endpoint }) }, async ({ user, body }) => {
  await removeDevice(user.id, body.endpoint)
  return ok({ removed: true })
})
