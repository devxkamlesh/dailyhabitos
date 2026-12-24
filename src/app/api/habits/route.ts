import { dayIn } from '@/lib/habits/day'
import { newHabits } from '@/lib/habits/input'
import { createHabits, loadHabits, MAX_HABITS } from '@/lib/habits/store'
import { remindersChanged } from '@/lib/jobs'
import { accountRoute, ok, problem } from '@/lib/middleware/account-route'

export const GET = accountRoute({ limit: 'api' }, async ({ user }) => ok(await loadHabits(user.id, dayIn(user.timeZone))))

export const POST = accountRoute(
  { limit: 'api', body: newHabits, bodyError: 'Give the habit a name, and choose at least one day.' },
  async ({ user, body }) => {
    const today = dayIn(user.timeZone)
    if (!(await createHabits(user.id, today, body.habits))) return problem(`You can have up to ${MAX_HABITS} habits.`, 409)
    if (body.habits.some((habit) => habit.reminders?.length)) remindersChanged()
    return ok(await loadHabits(user.id, today), 201)
  }
)
