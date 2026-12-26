/** POST /api/feedback: from inside the app. The answer goes to the address of the account. */

import { z } from 'zod'
import { saveMessage } from '@/lib/admin/messages'
import { KINDS, type Kind } from '@/lib/messages'
import { accountRoute, ok } from '@/lib/middleware/account-route'

const body = z.object({
  kind: z.enum(Object.keys(KINDS) as [Kind, ...Kind[]]),
  message: z.string().trim().min(10).max(10_000),
})

export const POST = accountRoute({ limit: 'sensitive', body, bodyError: 'Write at least 10 letters.' }, async ({ user, body: { kind, message } }) => {
  await saveMessage({ accountId: user.id, kind, name: user.fullName, email: user.email, body: message })
  return ok({ sent: true })
})
