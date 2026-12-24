/** POST /api/auth/reset-password/confirm: the new password. The token from the email is what allows it. */

import { after } from 'next/server'
import { z } from 'zod'
import { sendPasswordChangedEmail } from '@/lib/auth/email'
import { completePasswordReset, MIN_PASSWORD_LENGTH } from '@/lib/auth/service'
import { clearSessionCookie } from '@/lib/auth/session'
import { ok, problem, publicRoute } from '@/lib/middleware/account-route'

export const dynamic = 'force-dynamic'

export const POST = publicRoute(
  {
    limit: 'auth',
    body: z.object({ token: z.string().max(200), password: z.string().min(MIN_PASSWORD_LENGTH).max(200) }),
    bodyError: `Choose a password of at least ${MIN_PASSWORD_LENGTH} characters.`,
  },
  async ({ body }) => {
    const result = await completePasswordReset(body.token, body.password)
    if (!result.ok) return problem('That link has expired or was already used. Ask for a new one.')
    after(() => sendPasswordChangedEmail(result.email))
    const response = ok({ message: 'Your password is changed. Log in with the new one.' })
    clearSessionCookie(response)
    return response
  }
)
