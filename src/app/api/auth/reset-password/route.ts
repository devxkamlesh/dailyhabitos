/**
 * POST /api/auth/reset-password: emails a link for choosing a new password.
 *
 * The answer is the same, and takes the same time, whether or not the address has an account. Otherwise this
 * would tell anyone who asks which addresses are registered.
 */

import { after } from 'next/server'
import { z } from 'zod'
import { sendPasswordResetEmail } from '@/lib/auth/email'
import { issuePasswordReset } from '@/lib/auth/service'
import { ok, publicRoute } from '@/lib/middleware/account-route'

export const dynamic = 'force-dynamic'

export const POST = publicRoute(
  { limit: 'sensitive', body: z.object({ email: z.string().trim().email().max(254) }), bodyError: 'Enter a real email address.' },
  async ({ body }) => {
    after(async () => {
      const link = await issuePasswordReset(body.email)
      if (link) await sendPasswordResetEmail(link.email, link.token)
    })
    return ok({ message: 'If that address has an account, a link is on its way.' })
  }
)
