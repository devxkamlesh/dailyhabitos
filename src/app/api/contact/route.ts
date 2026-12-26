/** POST /api/contact: the form on the contact page, for anyone. */

import { z } from 'zod'
import { saveMessage } from '@/lib/admin/messages'
import { KINDS, type Kind } from '@/lib/messages'
import { ok, publicRoute } from '@/lib/middleware/account-route'

const body = z.object({
  name: z.string().trim().min(1).max(100),
  email: z.string().trim().max(254).email(),
  reason: z.enum(Object.keys(KINDS) as [Kind, ...Kind[]]).catch('general'),
  message: z.string().trim().min(10).max(10_000),
})

// Not tied to an account, also when they are logged in: anybody can type any address here.
export const POST = publicRoute(
  { limit: 'sensitive', body, bodyError: 'Fill in your name, your email address and a message of at least 10 letters.' },
  async ({ body: { name, email, reason, message } }) => {
    await saveMessage({ kind: reason, name, email: email.toLowerCase(), body: message })
    return ok({ sent: true })
  }
)
