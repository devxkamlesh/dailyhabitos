/** POST /api/auth/verify/resend: sends the confirmation email again, only ever to the account's own address. */

import { sendVerificationEmail } from '@/lib/auth/email'
import { issueEmailVerification } from '@/lib/auth/service'
import { accountRoute, ok, problem } from '@/lib/middleware/account-route'

export const dynamic = 'force-dynamic'

export const POST = accountRoute({ limit: 'sensitive' }, async ({ user }) => {
  const link = await issueEmailVerification(user.id)
  if (!link) return ok({ message: 'Your email is already confirmed.' })
  const { success } = await sendVerificationEmail(link.email, link.token)
  return success ? ok({ message: `Sent to ${link.email}. Check your inbox.` }) : problem('The email could not be sent. Try again later.', 502)
})
