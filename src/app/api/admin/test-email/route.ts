/** POST /api/admin/test-email: sends one to the admin who asks. */

import { sendLetter } from '@/lib/email'
import { ok, problem } from '@/lib/middleware/account-route'
import { adminRoute } from '@/lib/middleware/admin-route'

export const POST = adminRoute('health', { limit: 'sensitive' }, async ({ user }) => {
  const { success, error } = await sendLetter(user.email, {
    subject: 'Test email from Habitos',
    title: 'Email works',
    body: ['You asked for this in the admin area, under System health. There is nothing to do.'],
  })
  return success ? ok({ to: user.email }) : problem(`Not sent: ${error}`, 502)
})
