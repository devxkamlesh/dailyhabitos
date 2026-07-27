/**
 * API Route Auth Middleware
 *
 * Self-hosted replacement for the Supabase implementation. The exported shape is
 * deliberately unchanged (`validateAuth`, `validateAdminAuth`, `validateApiKey`,
 * `AuthContext`, `AuthResult`), because roughly 35 route handlers call these.
 * Swapping the implementation behind the same signatures is what lets the whole
 * API move off Supabase without touching those files.
 *
 * Two differences worth knowing:
 *   * `isAdmin` and `plan` are now real values, resolved in the same query as the
 *     user. The Supabase version hardcoded `plan: 'free'` and `isAdmin: false`
 *     with a comment saying to fetch them later, which meant plan gating in
 *     route handlers was reading a lie.
 *   * A banned user now fails authentication outright, so every API route
 *     rejects them. Previously the ban was only enforced on page navigations.
 */

import { createHash } from 'node:crypto'
import { NextRequest } from 'next/server'
import { query, queryOne } from '@/lib/db/pg'
import { getUserById, validateSession, type SessionUser } from '@/lib/auth/service'
import { sessionCookieName } from '@/lib/auth/session'

export interface AuthUser {
  id: string
  email: string
  fullName: string | null
  avatarUrl: string | null
  plan: 'free' | 'pro' | 'premium'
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
    plan: user.plan,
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

/**
 * Validates an API key for external integrations.
 *
 * Keys are compared by SHA-256 hash, so the plaintext key is never stored.
 */
export async function validateApiKey(request: NextRequest): Promise<AuthResult> {
  const apiKey = request.headers.get('X-API-Key')
  if (!apiKey) return { success: false, error: 'API key required', status: 401 }

  if (!apiKey.startsWith('dhOS_') || apiKey.length < 32) {
    return { success: false, error: 'Invalid API key format', status: 401 }
  }

  try {
    const keyHash = createHash('sha256').update(apiKey).digest('hex')

    const record = await queryOne<{
      id: string
      user_id: string
      is_active: boolean
      expires_at: Date | null
    }>(
      `SELECT id, user_id, is_active, expires_at FROM api_key WHERE key_hash = $1 LIMIT 1`,
      [keyHash]
    )

    if (!record) return { success: false, error: 'Invalid API key', status: 401 }
    if (!record.is_active) return { success: false, error: 'API key is disabled', status: 401 }
    if (record.expires_at && record.expires_at.getTime() < Date.now()) {
      return { success: false, error: 'API key has expired', status: 401 }
    }

    const user = await getUserById(record.user_id)
    if (!user || user.isBanned) return UNAUTHORIZED

    // Usage logging is best-effort: it must never delay or fail the request.
    void query(
      `INSERT INTO api_key_usage_log (api_key_id, endpoint, method, ip_address, user_agent)
       VALUES ($1, $2, $3, $4, $5)`,
      [
        record.id,
        request.nextUrl.pathname,
        request.method,
        request.headers.get('cf-connecting-ip') ??
          request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ??
          'unknown',
        request.headers.get('user-agent') ?? 'unknown',
      ]
    ).catch((error: Error) => console.error('API key usage log error:', error.message))

    return {
      success: true,
      context: { user: toAuthUser(user), userId: user.id, isAdmin: user.isAdmin },
    }
  } catch (error) {
    console.error('API key validation error:', error)
    return { success: false, error: 'API key validation failed', status: 500 }
  }
}
