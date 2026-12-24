/** POST /api/auth/verify: confirms an email address. Works logged out, because the link may open on another device. */

import { z } from 'zod'
import { completeEmailVerification } from '@/lib/auth/service'
import { ok, problem, publicRoute } from '@/lib/middleware/account-route'

export const dynamic = 'force-dynamic'

export const POST = publicRoute(
  { limit: 'auth', body: z.object({ token: z.string().max(200) }) },
  async ({ body }) =>
    (await completeEmailVerification(body.token))
      ? ok({ message: 'Your email is confirmed.' })
      : problem('That link has expired. Ask for a new one.')
)
