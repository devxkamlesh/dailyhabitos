import { canTick } from '@/lib/habits/day'
import { isId, tickChange } from '@/lib/habits/input'
import { setTick } from '@/lib/habits/store'
import { accountRoute, ok, problem } from '@/lib/middleware/account-route'

/** The device says which day it means. Any day that has begun can be changed. */
export const PUT = accountRoute({ limit: 'ticks', body: tickChange }, async ({ user, body, params }) => {
  if (!canTick(params.day) || params.day < '2000-01-01') return problem('That day cannot be ticked yet.')
  if (!isId(params.id) || !(await setTick(user.id, params.id, params.day, body))) return problem('That habit is not here any more.', 404)
  return ok({ saved: true })
})
