import { z } from 'zod'
import { loadFocus, startTimer } from '@/lib/focus/store'
import { MAX_MINUTES } from '@/lib/focus/types'
import { dayIn } from '@/lib/habits/day'
import { wakeJobs } from '@/lib/jobs'
import { accountRoute, ok, problem } from '@/lib/middleware/account-route'

export const GET = accountRoute({ limit: 'api' }, async ({ user }) => ok(await loadFocus(user.id, dayIn(user.timeZone))))

const body = z.object({ minutes: z.number().int().min(1).max(MAX_MINUTES), habitId: z.string().uuid().nullable() })

/** POST /api/focus: starts the timer. */
export const POST = accountRoute({ limit: 'api', body }, async ({ user, body }) => {
  const today = dayIn(user.timeZone)
  const result = await startTimer(user.id, today, body.minutes, body.habitId)
  if (result === 'busy') return problem('A timer is running already, maybe on another device.', 409)
  if (result === 'no habit') return problem('That habit is not here any more, or it does not count minutes.', 404)
  wakeJobs()
  return ok(await loadFocus(user.id, today), 201)
})
