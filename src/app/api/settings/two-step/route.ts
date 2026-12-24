/**
 * /api/settings/two-step
 * POST starts it and gives the QR code, PUT turns it on with the first code, DELETE turns it off.
 */

import { after } from 'next/server'
import { z } from 'zod'
import { sendTwoStepEmail } from '@/lib/auth/email'
import { confirmIdentity } from '@/lib/auth/service'
import { startTwoStep, turnOffTwoStep, turnOnTwoStep } from '@/lib/auth/two-step'
import { accountRoute, ok, problem } from '@/lib/middleware/account-route'
import { withCode } from './with-code'

export const dynamic = 'force-dynamic'

export const POST = accountRoute(
  { limit: 'sensitive', body: z.object({ confirm: z.string().max(320) }) },
  async ({ user, body }) => {
    // Someone at an unlocked laptop could otherwise put their own phone on the account and lock the owner out.
    if (!(await confirmIdentity(user.id, body.confirm))) return problem('That does not match. Try again.')
    const started = await startTwoStep(user.id, user.email)
    return started ? ok(started) : problem('Two-step login is already on.', 409)
  }
)

const code = z.object({ code: z.string().trim().min(1).max(30) })

export const PUT = accountRoute({ limit: 'auth', body: code, bodyError: 'Enter the code.' }, async ({ user, body }) => {
  const backupCodes = await turnOnTwoStep(user.id, body.code)
  if (!backupCodes) return problem('That code is not right. Check that your phone sets its time automatically, then try the next code.')
  after(() => sendTwoStepEmail(user.email, true))
  return ok({ backupCodes })
})

export const DELETE = accountRoute({ limit: 'auth', body: code, bodyError: 'Enter the code.' }, ({ user, body }) =>
  withCode(user.id, body.code, async () => {
    await turnOffTwoStep(user.id)
    after(() => sendTwoStepEmail(user.email, false))
    return ok(null)
  })
)
