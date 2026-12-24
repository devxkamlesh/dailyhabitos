import { dayIn } from '@/lib/habits/day'
import { habitOrder } from '@/lib/habits/input'
import { loadHabits, orderHabits } from '@/lib/habits/store'
import { accountRoute, ok } from '@/lib/middleware/account-route'

export const PUT = accountRoute({ limit: 'api', body: habitOrder }, async ({ user, body }) => {
  await orderHabits(user.id, body.ids)
  return ok(await loadHabits(user.id, dayIn(user.timeZone)))
})
