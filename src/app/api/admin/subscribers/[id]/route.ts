import { deleteSubscriber } from '@/lib/admin/subscribers'
import { isId } from '@/lib/admin/users'
import { ok, problem } from '@/lib/middleware/account-route'
import { adminRoute } from '@/lib/middleware/admin-route'

export const DELETE = adminRoute('newsletter', { limit: 'api' }, async ({ admin, params: { id } }) => {
  if (!isId(id)) return problem('This address is not on the list any more.', 404)
  await deleteSubscriber(admin, id)
  return ok({ deleted: true })
})
