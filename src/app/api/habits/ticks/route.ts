import { canTick } from '@/lib/habits/day'
import { tickChanges } from '@/lib/habits/input'
import { saveTicks } from '@/lib/habits/store'
import { accountRoute, ok, problem } from '@/lib/middleware/account-route'

/**
 * PUT /api/habits/ticks: saves ticks, also those made while there was no internet. The answer says what is saved
 * for each day now, or null when the habit is gone or the day has not begun.
 */
export const PUT = accountRoute({ limit: 'ticks', body: tickChanges }, async ({ user, body }) => {
  // They were kept on a device that somebody else has logged in to since.
  if (body.accountId !== user.id) return problem('These ticks belong to another account.', 409)
  const possible = body.ticks.filter((tick) => canTick(tick.day) && tick.day >= '2000-01-01')
  const saved = new Map((await saveTicks(user.id, possible)).map((tick) => [`${tick.habitId} ${tick.day}`, tick.amount]))
  return ok(body.ticks.map(({ habitId, day }) => ({ habitId, day, amount: saved.get(`${habitId} ${day}`) ?? null })))
})
