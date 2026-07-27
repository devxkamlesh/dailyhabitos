/**
 * Session management
 *
 * Opaque server-side sessions. The cookie carries:
 *
 *   v1.<userId>.<expiryUnix>.<randomToken>.<hmac>
 *
 * Two consumers, two levels of trust:
 *
 *   * Middleware runs on the edge and cannot open a database connection, so it
 *     verifies the HMAC and expiry only. Enough to decide "send this request to
 *     /login or let it through".
 *   * Route handlers verify the HMAC *and* look the session up in Postgres. That
 *     is the authority, and it is what makes revocation real: deleting the row
 *     kills the session even though the cookie still has a valid signature.
 *
 * Only sha256(randomToken + SESSION_SECRET) is stored, so a database dump cannot
 * be replayed as live sessions without also leaking the secret.
 */

import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto'

export const SESSION_DAYS = 30
const SESSION_MS = SESSION_DAYS * 86_400_000

/** Refresh at most hourly, so reads do not become a write per request. */
export const SESSION_REFRESH_MS = 3_600_000

const VERSION = 'v1'

/**
 * The `__Host-` prefix pins the cookie to this exact origin and forbids a Domain
 * attribute, which shuts down subdomain cookie injection. It requires Secure, so
 * plain-http local development uses the unprefixed name.
 */
export function sessionCookieName(): string {
  return process.env.NODE_ENV === 'production' ? '__Host-dhos_session' : 'dhos_session'
}

function secret(): string {
  const value = process.env.SESSION_SECRET
  if (!value || value.length < 32) {
    throw new Error('SESSION_SECRET must be set and at least 32 characters')
  }
  return value
}

/** Database primary key for a session: the token, salted with the secret. */
export function hashToken(token: string): string {
  return createHash('sha256').update(`${token}.${secret()}`).digest('hex')
}

function sign(payload: string): string {
  return createHmac('sha256', secret()).update(payload).digest('base64url')
}

export interface SessionCookie {
  userId: string
  expiresAt: number
  token: string
}

export function buildSessionCookie(userId: string, expiresAt: number): { value: string; token: string } {
  const token = randomBytes(32).toString('base64url')
  const payload = `${VERSION}.${userId}.${expiresAt}.${token}`
  return { value: `${payload}.${sign(payload)}`, token }
}

/**
 * Verifies structure, signature and expiry. No database access, so this is safe
 * to call from edge middleware.
 *
 * Returns null on anything suspicious rather than throwing: a malformed cookie is
 * an unauthenticated request, not a server error.
 */
export function verifySessionCookie(value: string | undefined): SessionCookie | null {
  if (!value) return null

  const parts = value.split('.')
  if (parts.length !== 5) return null

  const [version, userId, expiryRaw, token, signature] = parts
  if (version !== VERSION) return null

  const expiresAt = Number(expiryRaw)
  if (!Number.isFinite(expiresAt) || expiresAt <= Date.now()) return null

  const expected = sign(`${version}.${userId}.${expiryRaw}.${token}`)

  // Constant-time comparison: a fast-failing string compare leaks how much of a
  // forged signature was correct.
  const a = Buffer.from(signature)
  const b = Buffer.from(expected)
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null

  return { userId, expiresAt, token }
}

export function sessionExpiry(from: number = Date.now()): number {
  return from + SESSION_MS
}

/** Cookie attributes shared by set and clear, so they cannot drift apart. */
export function sessionCookieOptions(expires?: Date) {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    // Lax, not Strict: Strict breaks the return leg of an OAuth redirect and
    // means a link from an email lands the user logged out.
    sameSite: 'lax' as const,
    path: '/',
    ...(expires ? { expires } : {}),
  }
}

/** Single-use tokens for email verification and password reset. */
export function createVerificationToken(): { token: string; hash: string } {
  const token = randomBytes(32).toString('base64url')
  return { token, hash: hashToken(token) }
}
