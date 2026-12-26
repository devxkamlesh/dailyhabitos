/** POST /api/admin/posts: a new post. */

import { savePost } from '@/lib/admin/posts'
import { adminRoute } from '@/lib/middleware/admin-route'
import { answer, POST_ERROR, postInput } from './input'

export const POST = adminRoute('blog', { limit: 'api', body: postInput, bodyError: POST_ERROR }, async ({ admin, user, body }) =>
  answer(await savePost(admin, user.fullName, body))
)
