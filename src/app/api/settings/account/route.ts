/** /api/settings/account: DELETE asks for the account to be deleted in 7 days, POST keeps it after all. */

import { after } from 'next/server'
import { z } from 'zod'
import { cancelDeletion, scheduleDeletion } from '@/lib/auth/deletion'
import { sendDeletionScheduledEmail } from '@/lib/auth/email'
import { confirmIdentity } from '@/lib/auth/service'
import { accountRoute, ok, problem } from '@/lib/middleware/account-route'

export const dynamic = 'force-dynamic'

export const DELETE = accountRoute(
  { limit: 'sensitive', body: z.object({ confirm: z.string().max(320) }) },
  async ({ user, body }) => {
    if (!(await confirmIdentity(user.id, body.confirm))) return problem('That does not match. Nothing was changed.')
    const when = await scheduleDeletion(user.id)
    after(() => sendDeletionScheduledEmail(user.email, when))
    return ok({ deleteAt: when.toISOString() })
  }
)

export const POST = accountRoute({ limit: 'api' }, async ({ user }) => {
  await cancelDeletion(user.id)
  return ok({ deleteAt: null })
})
