/** POST /api/newsletter/subscribe: sends the email that asks for a yes. Nobody is on the list before that. */

import { z } from 'zod'
import { ok, problem, publicRoute } from '@/lib/middleware/account-route'
import { askToConfirm } from '@/lib/newsletter'

const body = z.object({ email: z.string().trim().max(254).email(), source: z.string().max(50).default('website') })

export const POST = publicRoute({ limit: 'sensitive', body, bodyError: 'That is not an email address.' }, async ({ body: { email, source } }) =>
  (await askToConfirm(email, source))
    ? ok({ message: 'Check your email. Open the link in it, and you are on the list.' })
    : problem('We could not send you an email just now. Try again later.', 503)
)
