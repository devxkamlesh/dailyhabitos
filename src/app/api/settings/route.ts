/** PATCH /api/settings: changes the name, avatar and preferences that are sent, and leaves the rest. */

import { z } from 'zod'
import { formatAvatar } from '@/lib/avatar'
import { getUserById } from '@/lib/auth/service'
import { query } from '@/lib/db/pg'
import { isTimeZone } from '@/lib/habits/day'
import { accountRoute, ok } from '@/lib/middleware/account-route'

export const dynamic = 'force-dynamic'

const body = z
  .object({
    name: z.string().trim().min(1).max(80),
    avatar: z.object({ style: z.string().regex(/^[a-z-]{1,30}$/), seed: z.string().trim().min(1).max(64).regex(/^.+$/) }),
    timeZone: z.string().refine(isTimeZone),
    theme: z.enum(['light', 'dark', 'system']),
    sound: z.boolean(),
  })
  .partial()
  .strict()

export const PATCH = accountRoute({ limit: 'api', body, bodyError: 'That could not be saved.' }, async ({ user, body }) => {
  await query(
    `update profile set
       name = coalesce($2, name), avatar = coalesce($3, avatar), time_zone = coalesce($4, time_zone),
       theme = coalesce($5, theme), sound = coalesce($6, sound)
     where account_id = $1`,
    [user.id, body.name ?? null, body.avatar ? formatAvatar(body.avatar) : null, body.timeZone ?? null, body.theme ?? null, body.sound ?? null]
  )
  return ok(await getUserById(user.id))
})
