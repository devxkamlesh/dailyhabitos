/**
 * Who may use the admin area. Every admin request goes through here.
 *
 * An admin must have a row in `admin` and two-step login turned on. ADMIN_IP_ALLOWLIST can also limit it to
 * certain addresses. The admin pages still use the role names on the left; phase 8 replaces them.
 */

import { NextRequest, NextResponse } from 'next/server'
import { queryOne } from '@/lib/db/pg'
import { validateSession } from '@/lib/auth/service'
import { sessionCookieName } from '@/lib/auth/session'
import { hasTwoStep } from '@/lib/auth/two-step'
import { validateIPAllowlist, isIPAllowlistEnabled } from './ip-allowlist'

export type AdminRole = 'super_admin' | 'admin' | 'moderator' | 'support'
const ROLES: Record<string, AdminRole> = { owner: 'super_admin', editor: 'admin', support: 'support' }

/** From least to most. */
const ROLE_HIERARCHY: AdminRole[] = ['support', 'moderator', 'admin', 'super_admin']

export interface AdminAuthContext {
  userId: string
  email: string
  role: AdminRole
}

export interface AdminAuthResult {
  success: boolean
  context?: AdminAuthContext
  error?: string
  status?: number
}

const refuse = (error: string, status: number): AdminAuthResult => ({ success: false, error, status })

export async function adminRole(accountId: string): Promise<AdminRole | null> {
  const row = await queryOne<{ role: string }>('select role from admin where account_id = $1', [accountId])
  return row ? ROLES[row.role] : null
}

export async function validateAdminAuth(request: NextRequest, requiredRole: AdminRole = 'admin'): Promise<AdminAuthResult> {
  try {
    if (isIPAllowlistEnabled() && !validateIPAllowlist(request).allowed) return refuse('Access denied - IP not authorized', 403)

    const user = await validateSession(request.cookies.get(sessionCookieName())?.value)
    if (!user) return refuse('Unauthorized', 401)

    const role = await adminRole(user.id)
    if (!role) return refuse('Admin access required', 403)
    if (!(await hasTwoStep(user.id))) return refuse('2FA_REQUIRED', 403)
    if (ROLE_HIERARCHY.indexOf(role) < ROLE_HIERARCHY.indexOf(requiredRole)) return refuse(`${requiredRole} access required`, 403)

    return { success: true, context: { userId: user.id, email: user.email, role } }
  } catch (error) {
    console.error('Admin auth error:', error)
    return refuse('Authentication failed', 500)
  }
}

export function adminAuthError(result: AdminAuthResult): NextResponse {
  return NextResponse.json({ success: false, error: result.error }, { status: result.status || 403 })
}
