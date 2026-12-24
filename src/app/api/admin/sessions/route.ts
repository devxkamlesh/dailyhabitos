/** Where somebody is logged in, for owners. GET lists it, DELETE logs them out everywhere. Both take `?userId=`. */

import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { getUserById, listSessions, revokeAllSessions } from '@/lib/auth/service'
import { query } from '@/lib/db/pg'
import { adminAuthError, validateAdminAuth } from '@/lib/middleware/admin-auth'

export const dynamic = 'force-dynamic'

async function find(request: NextRequest) {
  const id = z.string().uuid().safeParse(request.nextUrl.searchParams.get('userId'))
  return id.success ? getUserById(id.data) : null
}
const notFound = () => NextResponse.json({ success: false, error: 'User not found' }, { status: 404 })

export async function GET(request: NextRequest) {
  const auth = await validateAdminAuth(request, 'super_admin')
  if (!auth.success) return adminAuthError(auth)

  const user = await find(request)
  if (!user) return notFound()
  return NextResponse.json({ success: true, data: { sessions: await listSessions(user.id, undefined) } })
}

export async function DELETE(request: NextRequest) {
  const auth = await validateAdminAuth(request, 'super_admin')
  if (!auth.success) return adminAuthError(auth)

  const user = await find(request)
  if (!user) return notFound()
  await query("insert into admin_log (admin_id, action, target) values ($1, 'sessions_ended', $2)", [auth.context!.userId, user.id])
  await revokeAllSessions(user.id)
  return NextResponse.json({ success: true, data: { sessions: [] } })
}
