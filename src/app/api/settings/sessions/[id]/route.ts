/** DELETE /api/settings/sessions/[id]: logs out one device. */

import type { NextRequest } from 'next/server'
import { listSessions, revokeSession } from '@/lib/auth/service'
import { accountRoute, ok } from '@/lib/middleware/account-route'

export const dynamic = 'force-dynamic'

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  return accountRoute({ limit: 'api' }, async ({ user, cookie }) => {
    await revokeSession(user.id, id)
    return ok({ sessions: await listSessions(user.id, cookie) })
  })(request)
}
