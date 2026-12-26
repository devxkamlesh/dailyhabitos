/** POST /api/newsletter/unsubscribe: with the link from an email, or with an address. */

import { z } from 'zod'
import { ok, problem, publicRoute } from '@/lib/middleware/account-route'
import { stopByEmail, stopByToken } from '@/lib/newsletter'

const body = z.union([z.object({ token: z.string().max(300) }), z.object({ email: z.string().trim().max(254).email() })])

export const POST = publicRoute({ limit: 'auth', body, bodyError: 'That is not an email address.' }, async ({ body }) => {
  if ('email' in body) await stopByEmail(body.email)
  else if (!(await stopByToken(body.token))) return problem('That link did not work. Type your email address instead.')
  return ok({ stopped: true })
})
