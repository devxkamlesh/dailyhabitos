/** PATCH /api/admin/users/[id]: one thing at a time, and each of them is written down in the log. */

import { z } from 'zod'
import { closeAccount, logOutEverywhere, mayTouch, openAccount, setRole, type Outcome } from '@/lib/admin/users'
import { record } from '@/lib/admin/log'
import { may, ROLES } from '@/lib/admin/roles'
import { sendPasswordResetEmail } from '@/lib/auth/email'
import { getUserById, issuePasswordReset } from '@/lib/auth/service'
import { ok, problem } from '@/lib/middleware/account-route'
import { adminRoute } from '@/lib/middleware/admin-route'

const body = z.discriminatedUnion('action', [
  z.object({ action: z.literal('close'), reason: z.string().trim().max(500).default('') }),
  z.object({ action: z.literal('open') }),
  z.object({ action: z.literal('log-out') }),
  z.object({ action: z.literal('send-reset') }),
  z.object({ action: z.literal('role'), role: z.enum(ROLES).nullable() }),
])

const PROBLEMS: Record<Exclude<Outcome, 'done'>, string> = {
  missing: 'This account is closed or does not exist any more.',
  'is-admin': 'This is an admin. An owner has to take the admin rights away first.',
  yourself: 'You cannot do this to your own account.',
  'not-owner': 'Only an owner can do this.',
}
const answer = (outcome: Outcome) => (outcome === 'done' ? ok({ done: true }) : problem(PROBLEMS[outcome], outcome === 'missing' ? 404 : 409))

export const PATCH = adminRoute('users', { limit: 'api', body }, async ({ admin, params: { id }, body }) => {
  if (body.action === 'role') return may(admin.role, 'roles') ? answer(await setRole(admin, id, body.role)) : problem(PROBLEMS['not-owner'], 403)
  const allowed = await mayTouch(admin, id)
  if (allowed !== 'done') return answer(allowed)
  if (body.action === 'close') return answer(await closeAccount(admin, id, body.reason))
  if (body.action === 'open') return answer(await openAccount(admin, id))
  if (body.action === 'log-out') return answer(await logOutEverywhere(admin, id))

  const reset = await issuePasswordReset((await getUserById(id))!.email)
  if (!reset) return problem('No email was sent. The account is closed, or it already got three of these in the last hour.', 409)
  const { success } = await sendPasswordResetEmail(reset.email, reset.token)
  if (!success) return problem('The email could not be sent. System health may say why.', 502)
  await record(admin, 'Sent a password link', `user:${id}`)
  return ok({ done: true })
})
