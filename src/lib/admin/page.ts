/** For admin pages. Each page asks for itself, because a layout does not run again when somebody moves to another page. */

import { cache } from 'react'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { getCurrentUser, type SessionUser } from '@/lib/auth/server'
import { checkAdmin, type Admin } from './access'
import type { Area } from './roles'

/** The admin who is looking, or off to somewhere they may be. Asked once for each area and page load. */
export const adminPage = cache(async (area: Area): Promise<{ admin: Admin; user: SessionUser }> => {
  const user = await getCurrentUser()
  if (!user) redirect('/auth/expired?next=/admin')
  const admin = await checkAdmin(user.id, await headers(), area)
  // The security page tells admins why they are there.
  if (admin === 'two-step') redirect('/settings?section=security')
  if (admin === 'role') redirect('/admin')
  if (typeof admin === 'string') redirect('/dashboard')
  return { admin, user }
})
