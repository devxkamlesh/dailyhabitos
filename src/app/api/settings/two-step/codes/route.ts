/** POST /api/settings/two-step/codes: ten new backup codes. The old ones stop working. */

import { z } from 'zod'
import { replaceBackupCodes } from '@/lib/auth/two-step'
import { accountRoute, ok } from '@/lib/middleware/account-route'
import { withCode } from '../with-code'

export const dynamic = 'force-dynamic'

export const POST = accountRoute(
  { limit: 'auth', body: z.object({ code: z.string().trim().min(1).max(30) }), bodyError: 'Enter the code.' },
  ({ user, body }) => withCode(user.id, body.code, async () => ok({ backupCodes: await replaceBackupCodes(user.id) }))
)
