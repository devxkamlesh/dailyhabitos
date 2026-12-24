/** POST /api/settings/password: changes the password, or sets the first one for a Google account. */

import { after } from 'next/server'
import { z } from 'zod'
import { sendPasswordChangedEmail } from '@/lib/auth/email'
import { changePassword, MIN_PASSWORD_LENGTH } from '@/lib/auth/service'
import { accountRoute, ok, problem } from '@/lib/middleware/account-route'

export const dynamic = 'force-dynamic'

export const POST = accountRoute(
  {
    limit: 'sensitive',
    body: z.object({ current: z.string().max(200), next: z.string().min(MIN_PASSWORD_LENGTH).max(200) }),
    bodyError: `Choose a password of at least ${MIN_PASSWORD_LENGTH} characters.`,
  },
  async ({ user, body, cookie }) => {
    const result = await changePassword(user.id, body.current, body.next, cookie)
    if (!result.ok) return problem('Your current password is not right.')
    after(() => sendPasswordChangedEmail(user.email))
    return ok({ message: 'Password changed. Your other devices have been logged out.' })
  }
)
