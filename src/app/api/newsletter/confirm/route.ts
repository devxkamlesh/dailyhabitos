/** POST /api/newsletter/confirm: the yes from the first email. */

import { z } from 'zod'
import { ok, problem, publicRoute } from '@/lib/middleware/account-route'
import { confirmSubscriber } from '@/lib/newsletter'

const body = z.object({ token: z.string().max(300) })

export const POST = publicRoute({ limit: 'auth', body }, async ({ body: { token } }) =>
  (await confirmSubscriber(token)) ? ok({ confirmed: true }) : problem('This link is too old, or a part of it is missing. Sign up again to get a new one.')
)
