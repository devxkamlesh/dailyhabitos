import { z } from 'zod'
import { loadFocus, pauseTimer, resumeTimer, stopTimer } from '@/lib/focus/store'
import { dayIn } from '@/lib/habits/day'
import { isId } from '@/lib/habits/input'
import { wakeJobs } from '@/lib/jobs'
import { accountRoute, ok } from '@/lib/middleware/account-route'

const body = z.object({ action: z.enum(['pause', 'resume', 'stop']) })

/** PATCH /api/focus/[id]. A timer that is over or was changed on another device is no problem: the answer says how it is now. */
export const PATCH = accountRoute({ limit: 'api', body }, async ({ user, params, body }) => {
  const today = dayIn(user.timeZone)
  if (isId(params.id)) {
    if (body.action === 'pause') await pauseTimer(user.id, params.id)
    else if (body.action === 'stop') await stopTimer(user.id, params.id)
    else {
      await resumeTimer(user.id, params.id, today)
      wakeJobs()
    }
  }
  return ok(await loadFocus(user.id, today))
})
