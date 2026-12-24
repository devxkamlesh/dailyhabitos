import { dayIn } from '@/lib/habits/day'
import { habitChange, isId } from '@/lib/habits/input'
import { deleteHabit, loadHabits, pauseHabit, updateHabit } from '@/lib/habits/store'
import { remindersChanged } from '@/lib/jobs'
import { accountRoute, ok, problem } from '@/lib/middleware/account-route'

const MISSING = 'That habit is not here any more.'

/** The badges are written down first in both, because a badge stays even if a change shortens the streak. */
export const PATCH = accountRoute(
  { limit: 'api', body: habitChange, bodyError: 'Give the habit a name, and choose at least one day.' },
  async ({ user, body, params }) => {
    if (!isId(params.id)) return problem(MISSING, 404)
    const today = dayIn(user.timeZone)
    await loadHabits(user.id, today)
    const found = 'paused' in body
      ? await pauseHabit(user.id, params.id, today, body.paused)
      : await updateHabit(user.id, params.id, today, body)
    if ('reminders' in body) remindersChanged()
    return found ? ok(await loadHabits(user.id, today)) : problem(MISSING, 404)
  }
)

export const DELETE = accountRoute({ limit: 'api' }, async ({ user, params }) => {
  if (!isId(params.id)) return problem(MISSING, 404)
  const today = dayIn(user.timeZone)
  await loadHabits(user.id, today)
  await deleteHabit(user.id, params.id)
  return ok(await loadHabits(user.id, today))
})
