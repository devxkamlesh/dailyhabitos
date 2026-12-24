import { isId } from '@/lib/habits/input'
import { listNotes } from '@/lib/habits/store'
import { accountRoute, ok } from '@/lib/middleware/account-route'

export const GET = accountRoute({ limit: 'api' }, async ({ user, params }) => ok(isId(params.id) ? await listNotes(user.id, params.id) : []))
