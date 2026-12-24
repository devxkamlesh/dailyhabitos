import { canTick } from '@/lib/habits/day'
import { isId, noteChange } from '@/lib/habits/input'
import { listNotes, saveNote } from '@/lib/habits/store'
import { accountRoute, ok, problem } from '@/lib/middleware/account-route'

export const GET = accountRoute({ limit: 'api' }, async ({ user, params }) => ok(isId(params.id) ? await listNotes(user.id, params.id) : []))

export const PUT = accountRoute({ limit: 'api', body: noteChange }, async ({ user, params, body }) => {
  if (!canTick(body.day) || body.day < '2000-01-01') return problem('That day has not begun yet.')
  if (!isId(params.id) || !(await saveNote(user.id, params.id, body.day, body.note))) return problem('That habit is not here any more.', 404)
  return ok({ saved: true })
})
