/** PATCH /api/settings: changes the name, avatar and preferences that are sent, and leaves the rest. */

import { z } from 'zod'
import { formatAvatar } from '@/lib/avatar'
import { getUserById } from '@/lib/auth/service'
import { query } from '@/lib/db/pg'
import { isTimeZone } from '@/lib/habits/day'
import { remindersChanged } from '@/lib/jobs'
import { accountRoute, ok } from '@/lib/middleware/account-route'
import { moveReminders } from '@/lib/reminders/store'
import { isClock } from '@/lib/reminders/times'

export const dynamic = 'force-dynamic'

const body = z
  .object({
    name: z.string().trim().min(1).max(80),
    avatar: z.object({ style: z.string().regex(/^[a-z-]{1,30}$/), seed: z.string().trim().min(1).max(64).regex(/^.+$/) }),
    timeZone: z.string().refine(isTimeZone),
    theme: z.enum(['light', 'dark', 'system']),
    sound: z.boolean(),
    reminders: z.boolean(),
    /** Null for none. */
    quiet: z.object({ from: z.string().refine(isClock), until: z.string().refine(isClock) }).nullable(),
  })
  .partial()
  .strict()

export const PATCH = accountRoute({ limit: 'api', body, bodyError: 'That could not be saved.' }, async ({ user, body }) => {
  await query(
    `update profile set
       name = coalesce($2, name), avatar = coalesce($3, avatar), time_zone = coalesce($4, time_zone),
       theme = coalesce($5, theme), sound = coalesce($6, sound),
       push_reminders = coalesce($7, push_reminders),
       quiet_from = case when $8 then $9::time else quiet_from end, quiet_until = case when $8 then $10::time else quiet_until end
     where account_id = $1`,
    [
      user.id, body.name ?? null, body.avatar ? formatAvatar(body.avatar) : null, body.timeZone ?? null, body.theme ?? null, body.sound ?? null,
      body.reminders ?? null, body.quiet !== undefined, body.quiet?.from ?? null, body.quiet?.until ?? null,
    ]
  )
  if (body.timeZone && body.timeZone !== user.timeZone) {
    await moveReminders(user.id)
    remindersChanged()
  }
  return ok(await getUserById(user.id))
})
