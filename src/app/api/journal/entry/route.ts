import { canTick, isDay } from '@/lib/habits/day'
import { entryChange } from '@/lib/journal/input'
import { loadEntry, saveEntry } from '@/lib/journal/store'
import { accountRoute, ok, problem } from '@/lib/middleware/account-route'

/** GET /api/journal/entry?day=2026-12-25 */
export const GET = accountRoute({ limit: 'api' }, async ({ user, request }) => {
  const day = request.nextUrl.searchParams.get('day')
  return isDay(day) ? ok(await loadEntry(user.id, day)) : problem('That is not a day.')
})

/** `saved` is false when another device changed the entry in the meantime. Then `entry` is what that device wrote. */
export const PUT = accountRoute({ limit: 'ticks', body: entryChange, bodyError: 'That text is too long to save.' }, async ({ user, body }) => {
  const { accountId, day, version, ...input } = body
  if (accountId !== user.id) return problem('You are logged in with another account now.', 403)
  if (!canTick(day) || day < '2000-01-01') return problem('That day has not begun yet.')
  return ok(await saveEntry(user.id, day, input, version))
})
