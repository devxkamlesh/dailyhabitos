/**
 * API Route Auth Middleware
 *
 * Self-hosted replacement for the Supabase implementation. The exported shape is
 * deliberately unchanged (`validateAuth`, `validateAdminAuth`,
 * `AuthContext`, `AuthResult`), because roughly 35 route handlers call these.
 * Swapping the implementation behind the same signatures is what lets the whole
 * API move off Supabase without touching those files.
 *
 * Two differences worth knowing:
 *   * `isAdmin` is now a real value, resolved in the same query as the
 *     user. The Supabase version hardcoded `isAdmin: false`.
 *   * A banned user now fails authentication outright, so every API route
 *     rejects them. Previously the ban was only enforced on page navigations.
 */

import { NextRequest } from 'next/server'
import { validateSession, type SessionUser } from '@/lib/auth/service'
import { sessionCookieName } from '@/lib/auth/session'

export interface AuthUser {
  id: string
  email: string
  fullName: string | null
  avatarUrl: string | null
  isAdmin: boolean
  createdAt: string
}

export interface AuthContext {
  user: AuthUser
  userId: string
  isAdmin: boolean
}

export interface AuthResult {
  success: boolean
  context?: AuthContext
  error?: string
  status?: number
}

function toAuthUser(user: SessionUser): AuthUser {
  return {
    id: user.id,
    email: user.email,
    fullName: user.fullName,
    avatarUrl: user.avatarUrl,
    isAdmin: user.isAdmin,
    createdAt: user.createdAt,
  }
}

const UNAUTHORIZED: AuthResult = { success: false, error: 'Unauthorized', status: 401 }

/**
 * Validates the session cookie for an API route.
 *
 * Also accepts `Authorization: Bearer <session-token>` so API clients and tests
 * can authenticate without a cookie jar. It is the same opaque session token, not
 * a JWT, so there is nothing to forge and revocation applies identically.
 */
export async function validateAuth(request: NextRequest): Promise<AuthResult> {
  try {
    const cookieValue =
      request.cookies.get(sessionCookieName())?.value ?? extractBearerToken(request) ?? undefined

    const user = await validateSession(cookieValue)
    if (!user) return UNAUTHORIZED

    return {
      success: true,
      context: { user: toAuthUser(user), userId: user.id, isAdmin: user.isAdmin },
    }
  } catch (error) {
    console.error('Auth validation error:', error)
    return { success: false, error: 'Authentication failed', status: 500 }
  }
}

/**
 * Same as validateAuth, then requires an active admin role.
 *
 * The admin role is resolved in the user query (with its expiry checked), so this
 * costs no extra round trip.
 */
export async function validateAdminAuth(request: NextRequest): Promise<AuthResult> {
  const result = await validateAuth(request)
  if (!result.success) return result

  if (!result.context?.isAdmin) {
    return { success: false, error: 'Admin access required', status: 403 }
  }

  return result
}

export function extractBearerToken(request: NextRequest): string | null {
  const header = request.headers.get('Authorization')
  if (!header?.startsWith('Bearer ')) return null
  return header.slice(7)
}
