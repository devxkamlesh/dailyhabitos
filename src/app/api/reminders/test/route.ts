import { accountRoute, ok, problem } from '@/lib/middleware/account-route'
import { notify } from '@/lib/reminders/store'

/** POST /api/reminders/test: sends one notification to every device of this person. */
export const POST = accountRoute({ limit: 'sensitive' }, async ({ user }) => {
  const sent = await notify(new Map([[user.id, { title: 'It works', body: 'Your reminders will look like this.', tag: 'test' }]]))
  return sent ? ok({ sent }) : problem('It could not be sent. Turn reminders off and on again on this device.', 502)
})
