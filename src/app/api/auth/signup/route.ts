/** POST /api/auth/signup: makes an account and logs in. */

import { after } from 'next/server'
import { z } from 'zod'
import { sendVerificationEmail } from '@/lib/auth/email'
import { deviceOf } from '@/lib/auth/request'
import { issueEmailVerification, MIN_PASSWORD_LENGTH, signUp } from '@/lib/auth/service'
import { setSessionCookie } from '@/lib/auth/session'
import { ok, problem, publicRoute } from '@/lib/middleware/account-route'

export const dynamic = 'force-dynamic'

export const POST = publicRoute(
  {
    limit: 'signup',
    body: z.object({
      // The same limit as the database.
      email: z.string().trim().toLowerCase().email().max(254),
      // Length matters more than symbols. The upper limit stops huge passwords from keeping the server busy.
      password: z.string().min(MIN_PASSWORD_LENGTH).max(200),
      name: z.string().trim().min(1).max(80),
      timeZone: z.string().max(64).nullish(),
    }),
    bodyError: `Enter your name, a real email address and a password of at least ${MIN_PASSWORD_LENGTH} characters.`,
  },
  async ({ request, body }) => {
    const result = await signUp(body, deviceOf(request))
    if (!result.ok) return problem('There is already an account with that email. Log in instead.', 409)

    // After the answer, so a slow email service does not keep anyone waiting.
    after(async () => {
      const link = await issueEmailVerification(result.accountId)
      if (link) await sendVerificationEmail(link.email, link.token)
    })
    const response = ok({ needsCode: false }, 201)
    setSessionCookie(response, result.cookie)
    return response
  }
)
