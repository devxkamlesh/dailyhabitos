/** PUT and DELETE /api/admin/posts/[id] */

import { z } from 'zod'
import { deletePost, savePost } from '@/lib/admin/posts'
import { isId } from '@/lib/admin/users'
import { ok, problem } from '@/lib/middleware/account-route'
import { adminRoute } from '@/lib/middleware/admin-route'
import { answer, POST_ERROR, postInput } from '../input'

const body = z.intersection(postInput, z.object({ version: z.string().max(100) }))

export const PUT = adminRoute('blog', { limit: 'api', body, bodyError: POST_ERROR }, async ({ admin, user, params: { id }, body: { version, ...post } }) =>
  isId(id) ? answer(await savePost(admin, user.fullName, post, { id, version })) : problem('This post does not exist.', 404)
)

export const DELETE = adminRoute('blog', { limit: 'api' }, async ({ admin, params: { id } }) => {
  if (!isId(id)) return problem('This post does not exist.', 404)
  await deletePost(admin, id)
  return ok({ deleted: true })
})
