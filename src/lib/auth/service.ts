/**
 * Authentication service
 *
 * Replaces Supabase Auth. Owns account creation, credential verification,
 * session lifecycle, and the account bootstrap that Supabase's
 * `on_auth_user_created` trigger used to do.
 *
 * Everything here is server-only and speaks to Postgres directly.
 */

import type { PoolClient } from 'pg'
import { isUniqueViolation, query, queryOne, transaction } from '@/lib/db/pg'
import { fakeVerify, hashPassword, verifyPassword, type PasswordAlgorithm } from './password'
import {
  buildSessionCookie,
  createVerificationToken,
  hashToken,
  SESSION_REFRESH_MS,
  sessionExpiry,
  verifySessionCookie,
} from './session'

export interface SessionUser {
  id: string
  email: string
  fullName: string | null
  avatarUrl: string | null
  plan: 'free' | 'pro' | 'premium'
  isAdmin: boolean
  isBanned: boolean
  emailVerified: boolean
  createdAt: string
}

export type AuthFailure =
  | 'invalid_credentials'
  | 'email_taken'
  | 'account_locked'
  | 'weak_password'
  | 'not_configured'

export interface AuthResult<T> {
  success: boolean
  data?: T
  error?: AuthFailure
  /** Seconds to wait, when the failure is a lockout. */
  retryAfter?: number
}

/** Five wrong attempts, then a 15 minute lockout on that account. */
const MAX_FAILED_LOGINS = 5
const LOCKOUT_MS = 15 * 60_000

/**
 * One query for everything a request needs about the caller.
 *
 * Joins plan and admin role in, because the alternative is three round trips on
 * every authenticated API call.
 */
const USER_SELECT = `
  SELECT
    u.id,
    u.email,
    u.email_confirmed_at,
    u.created_at,
    u.encrypted_password,
    u.password_algorithm,
    u.failed_login_count,
    u.locked_until,
    p.display_name          AS full_name,
    p.avatar_url            AS avatar_url,
    COALESCE(pu.is_banned, false) AS is_banned,
    COALESCE(s.plan_key, 'free')  AS plan_key,
    (ar.user_id IS NOT NULL) AS is_admin
  FROM auth.users u
  LEFT JOIN "user" pu               ON pu.id = u.id
  LEFT JOIN user_profile p          ON p.user_id = u.id
  LEFT JOIN user_subscription s     ON s.user_id = u.id AND s.status = 'active'
  LEFT JOIN user_admin_role ar      ON ar.user_id = u.id
                                    AND (ar.expires_at IS NULL OR ar.expires_at > NOW())
`

interface UserRow {
  id: string
  email: string
  email_confirmed_at: Date | null
  created_at: Date
  encrypted_password: string | null
  /** NULL on Google-only accounts, which have no password hash to describe. */
  password_algorithm: PasswordAlgorithm | null
  failed_login_count: number
  locked_until: Date | null
  full_name: string | null
  avatar_url: string | null
  is_banned: boolean
  plan_key: string
  is_admin: boolean
}

function toSessionUser(row: UserRow): SessionUser {
  return {
    id: row.id,
    email: row.email,
    fullName: row.full_name,
    avatarUrl: row.avatar_url,
    plan: (['free', 'pro', 'premium'].includes(row.plan_key) ? row.plan_key : 'free') as SessionUser['plan'],
    isAdmin: row.is_admin,
    isBanned: row.is_banned,
    emailVerified: row.email_confirmed_at !== null,
    createdAt: row.created_at.toISOString(),
  }
}

// ============================================
// ACCOUNT BOOTSTRAP
// ============================================

/**
 * Creates the public-schema rows a new account needs.
 *
 * Supabase did this from an `on_auth_user_created` trigger, which the compatibility
 * shim still defines on auth.users. That trigger derives the display name from the
 * email local part and knows nothing about the name the user typed or their Google
 * profile picture.
 *
 * It fires on the INSERT above, before this runs, so `ON CONFLICT DO NOTHING` would
 * silently lose to it and every account would be named after its email address.
 * Hence DO UPDATE on the two columns we genuinely know better. `username` is left
 * alone because the trigger's value is already unique and rewriting it risks a
 * collision for no benefit.
 *
 * Runs inside the caller's transaction: an account with no reward_balance row is
 * worse than a failed signup, because the failure surfaces later and somewhere else.
 */
async function bootstrapAccount(
  client: PoolClient,
  userId: string,
  email: string,
  displayName: string,
  avatarUrl: string | null
): Promise<void> {
  const username = `${displayName.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 15)}${Math.floor(Math.random() * 9999)}`

  await client.query(
    `INSERT INTO "user" (id, email) VALUES ($1, $2) ON CONFLICT (id) DO NOTHING`,
    [userId, email]
  )

  await client.query(
    `INSERT INTO user_profile (user_id, username, display_name, avatar_url, avatar_config)
     VALUES ($1, $2, $3, $4, $5)
     ON CONFLICT (user_id) DO UPDATE
        SET display_name = EXCLUDED.display_name,
            avatar_url   = COALESCE(EXCLUDED.avatar_url, user_profile.avatar_url),
            updated_at   = NOW()`,
    [
      userId,
      username,
      displayName,
      // Google supplies a profile picture; password signups get a generated avatar.
      avatarUrl ?? `https://api.dicebear.com/7.x/avataaars/svg?seed=${userId}`,
      JSON.stringify({ style: 'avataaars', seed: userId }),
    ]
  )

  await client.query(
    `INSERT INTO user_setting (user_id) VALUES ($1) ON CONFLICT (user_id) DO NOTHING`,
    [userId]
  )

  await client.query(
    `INSERT INTO reward_balance (user_id, xp, total_xp, coins, gems, level)
     VALUES ($1, 0, 0, 100, 0, 1) ON CONFLICT (user_id) DO NOTHING`,
    [userId]
  )
}

// ============================================
// SIGN UP
// ============================================

export async function signUp(input: {
  email: string
  password: string
  fullName: string
  userAgent?: string | null
  ipAddress?: string | null
}): Promise<AuthResult<{ user: SessionUser; cookieValue: string; expiresAt: number }>> {
  if (input.password.length < 10) {
    return { success: false, error: 'weak_password' }
  }

  const email = input.email.trim().toLowerCase()
  const passwordHash = await hashPassword(input.password)

  try {
    const userId = await transaction(async (client) => {
      const inserted = await client.query<{ id: string }>(
        `INSERT INTO auth.users (email, encrypted_password, password_algorithm, raw_user_meta_data)
         VALUES ($1, $2, 'scrypt', $3)
         RETURNING id`,
        [email, passwordHash, JSON.stringify({ full_name: input.fullName })]
      )

      const id = inserted.rows[0].id
      const display = input.fullName.trim() || email.split('@')[0]

      await bootstrapAccount(client, id, email, display, null)

      return id
    })

    const session = await createSession(userId, input.userAgent, input.ipAddress)
    const user = await getUserById(userId)
    if (!user) return { success: false, error: 'invalid_credentials' }

    return { success: true, data: { user, ...session } }
  } catch (error) {
    // Uniqueness is enforced by a lower(email) index. Letting the constraint
    // reject the insert avoids the race a pre-flight SELECT would leave open.
    if (isUniqueViolation(error)) return { success: false, error: 'email_taken' }
    throw error
  }
}

// ============================================
// SIGN IN
// ============================================

export async function signIn(input: {
  email: string
  password: string
  userAgent?: string | null
  ipAddress?: string | null
}): Promise<AuthResult<{ user: SessionUser; cookieValue: string; expiresAt: number }>> {
  const email = input.email.trim().toLowerCase()

  const row = await queryOne<UserRow>(`${USER_SELECT} WHERE lower(u.email) = $1 LIMIT 1`, [email])

  if (!row) {
    // Spend comparable time so a missing address and a wrong password are
    // indistinguishable from outside.
    await fakeVerify(input.password)
    return { success: false, error: 'invalid_credentials' }
  }

  if (row.locked_until && row.locked_until.getTime() > Date.now()) {
    return {
      success: false,
      error: 'account_locked',
      retryAfter: Math.ceil((row.locked_until.getTime() - Date.now()) / 1000),
    }
  }

  // A Google-only account has encrypted_password NULL, so this returns invalid and
  // the request is treated as a wrong password. That is the right answer: there is
  // no password on the account to get right.
  const { valid, needsRehash } = await verifyPassword(
    input.password,
    row.encrypted_password,
    row.password_algorithm ?? 'scrypt'
  )

  if (!valid) {
    await registerFailedLogin(row.id, row.failed_login_count)
    return { success: false, error: 'invalid_credentials' }
  }

  // Upgrade a Supabase-era bcrypt hash to scrypt now that the plaintext is known
  // and verified. Users migrate silently instead of being forced through a reset.
  if (needsRehash) {
    const upgraded = await hashPassword(input.password)
    await query(
      `UPDATE auth.users SET encrypted_password = $2, password_algorithm = 'scrypt', updated_at = NOW() WHERE id = $1`,
      [row.id, upgraded]
    )
  }

  await query(
    `UPDATE auth.users
        SET failed_login_count = 0, locked_until = NULL, last_sign_in_at = NOW(), updated_at = NOW()
      WHERE id = $1`,
    [row.id]
  )

  const session = await createSession(row.id, input.userAgent, input.ipAddress)
  return { success: true, data: { user: toSessionUser(row), ...session } }
}

async function registerFailedLogin(userId: string, current: number): Promise<void> {
  const next = current + 1
  const lock = next >= MAX_FAILED_LOGINS

  await query(
    `UPDATE auth.users
        SET failed_login_count = $2,
            locked_until = CASE WHEN $3 THEN NOW() + make_interval(secs => $4) ELSE locked_until END,
            updated_at = NOW()
      WHERE id = $1`,
    [userId, lock ? 0 : next, lock, LOCKOUT_MS / 1000]
  )
}

// ============================================
// GOOGLE SIGN-IN
// ============================================

/**
 * Signs in with a verified Google identity, creating or linking the account.
 *
 * Three cases, in this order:
 *
 *   1. `google_sub` already known -> that is the account. Matching on the subject
 *      claim rather than the email is what makes this safe: a Workspace admin can
 *      reassign an email address, and keying on email would eventually hand one
 *      person's account to another.
 *   2. Email matches an existing password account -> link it, so someone who signed
 *      up with a password can also use the Google button without ending up with two
 *      accounts. Only done when Google says the address is verified; otherwise
 *      anyone could create an unverified Google account for someone else's address
 *      and take over their account.
 *   3. Neither -> create a new account with no password, and the same profile
 *      bootstrap that signUp does.
 */
export async function signInWithGoogle(input: {
  sub: string
  email: string
  emailVerified: boolean
  name: string | null
  picture: string | null
  userAgent?: string | null
  ipAddress?: string | null
}): Promise<AuthResult<{ user: SessionUser; cookieValue: string; expiresAt: number; isNew: boolean }>> {
  const email = input.email.trim().toLowerCase()

  const bySub = await queryOne<{ id: string }>(
    `SELECT id FROM auth.users WHERE google_sub = $1 LIMIT 1`,
    [input.sub]
  )

  let userId = bySub?.id ?? null
  let isNew = false

  if (!userId) {
    const byEmail = await queryOne<{ id: string; google_sub: string | null }>(
      `SELECT id, google_sub FROM auth.users WHERE lower(email) = $1 LIMIT 1`,
      [email]
    )

    if (byEmail) {
      // An unverified Google address must never be allowed to claim an existing
      // account: that is account takeover with extra steps.
      if (!input.emailVerified) {
        return { success: false, error: 'invalid_credentials' }
      }

      // Already linked to a different Google account: refuse rather than silently
      // repointing the login.
      if (byEmail.google_sub && byEmail.google_sub !== input.sub) {
        return { success: false, error: 'invalid_credentials' }
      }

      await query(
        `UPDATE auth.users
            SET google_sub = $2,
                email_confirmed_at = COALESCE(email_confirmed_at, NOW()),
                updated_at = NOW()
          WHERE id = $1`,
        [byEmail.id, input.sub]
      )
      userId = byEmail.id
    }
  }

  if (!userId) {
    // Brand new account. No password is set, so signIn() will always reject a
    // password attempt for it until the user sets one from settings.
    if (!input.emailVerified) {
      return { success: false, error: 'invalid_credentials' }
    }

    const display = input.name?.trim() || email.split('@')[0]

    try {
      userId = await transaction(async (client) => {
        const inserted = await client.query<{ id: string }>(
          `INSERT INTO auth.users (email, google_sub, email_confirmed_at, password_algorithm, raw_user_meta_data)
           VALUES ($1, $2, NOW(), NULL, $3)
           RETURNING id`,
          [email, input.sub, JSON.stringify({ full_name: display, avatar_url: input.picture })]
        )

        const id = inserted.rows[0].id
        await bootstrapAccount(client, id, email, display, input.picture)
        return id
      })
      isNew = true
    } catch (error) {
      // Two concurrent first-time sign-ins for the same account: the loser reads the
      // row the winner just created instead of failing.
      if (isUniqueViolation(error)) {
        const existing = await queryOne<{ id: string }>(
          `SELECT id FROM auth.users WHERE google_sub = $1 OR lower(email) = $2 LIMIT 1`,
          [input.sub, email]
        )
        if (!existing) throw error
        userId = existing.id
      } else {
        throw error
      }
    }
  }

  const user = await getUserById(userId)
  if (!user) return { success: false, error: 'invalid_credentials' }
  if (user.isBanned) return { success: false, error: 'invalid_credentials' }

  await query(
    `UPDATE auth.users
        SET failed_login_count = 0, locked_until = NULL, last_sign_in_at = NOW(), updated_at = NOW()
      WHERE id = $1`,
    [userId]
  )

  const session = await createSession(userId, input.userAgent, input.ipAddress)
  return { success: true, data: { user, ...session, isNew } }
}

// ============================================
// SESSIONS
// ============================================

async function createSession(
  userId: string,
  userAgent?: string | null,
  ipAddress?: string | null
): Promise<{ cookieValue: string; expiresAt: number }> {
  const expiresAt = sessionExpiry()
  const { value, token } = buildSessionCookie(userId, expiresAt)

  await query(
    `INSERT INTO auth.session (id, user_id, expires_at, user_agent, ip_address)
     VALUES ($1, $2, to_timestamp($3 / 1000.0), $4, $5)`,
    [hashToken(token), userId, expiresAt, userAgent?.slice(0, 300) ?? null, ipAddress?.slice(0, 60) ?? null]
  )

  return { cookieValue: value, expiresAt }
}

/**
 * Full validation: signature, expiry, and the session row.
 *
 * The database lookup is what makes sign-out and "revoke all sessions" real. A
 * signature check alone would keep honouring a cookie whose session was deleted.
 */
export async function validateSession(cookieValue: string | undefined): Promise<SessionUser | null> {
  const parsed = verifySessionCookie(cookieValue)
  if (!parsed) return null

  const sessionId = hashToken(parsed.token)

  const row = await queryOne<UserRow & { session_expires: Date; last_seen_at: Date }>(
    `${USER_SELECT}
     INNER JOIN auth.session sess ON sess.user_id = u.id
     WHERE sess.id = $1 AND sess.expires_at > NOW()
     LIMIT 1`,
    [sessionId]
  )

  if (!row) return null

  // A banned user's session is not merely denied at the page level: it stops
  // authenticating at all, so every API route rejects it too.
  if (row.is_banned) return null

  // Sliding expiry, throttled so an active user does not cause a write per request.
  if (Date.now() - new Date(row.last_seen_at).getTime() > SESSION_REFRESH_MS) {
    await query(
      `UPDATE auth.session
          SET last_seen_at = NOW(), expires_at = NOW() + make_interval(days => $2)
        WHERE id = $1`,
      [sessionId, 30]
    )
  }

  return toSessionUser(row)
}

export async function signOut(cookieValue: string | undefined): Promise<void> {
  const parsed = verifySessionCookie(cookieValue)
  if (!parsed) return
  await query(`DELETE FROM auth.session WHERE id = $1`, [hashToken(parsed.token)])
}

/** Used after a password change: every other device is logged out. */
export async function signOutEverywhereElse(userId: string, keepCookie: string | undefined): Promise<void> {
  const parsed = verifySessionCookie(keepCookie)
  if (parsed) {
    await query(`DELETE FROM auth.session WHERE user_id = $1 AND id <> $2`, [userId, hashToken(parsed.token)])
  } else {
    await query(`DELETE FROM auth.session WHERE user_id = $1`, [userId])
  }
}

export interface ActiveSession {
  id: string
  createdAt: string
  lastSeenAt: string
  expiresAt: string
  userAgent: string | null
  ipAddress: string | null
  isCurrent: boolean
}

/**
 * Every live session for one user.
 *
 * Supabase Auth had no API for this, so the old settings page could only ever
 * show "current device" as a single hardcoded row. Server-side sessions make the
 * real list available, and make revoking one of them a DELETE.
 *
 * The id is safe to send to the client: it is sha256(token + SESSION_SECRET), so
 * it identifies a session without being usable as one.
 */
export async function listSessions(
  userId: string,
  currentCookie: string | undefined
): Promise<ActiveSession[]> {
  const parsed = verifySessionCookie(currentCookie)
  const currentId = parsed ? hashToken(parsed.token) : null

  const rows = await query<{
    id: string
    created_at: Date
    last_seen_at: Date
    expires_at: Date
    user_agent: string | null
    ip_address: string | null
  }>(
    `SELECT id, created_at, last_seen_at, expires_at, user_agent, ip_address
       FROM auth.session
      WHERE user_id = $1 AND expires_at > NOW()
      ORDER BY last_seen_at DESC`,
    [userId]
  )

  return rows.map((row) => ({
    id: row.id,
    createdAt: row.created_at.toISOString(),
    lastSeenAt: row.last_seen_at.toISOString(),
    expiresAt: row.expires_at.toISOString(),
    userAgent: row.user_agent,
    ipAddress: row.ip_address,
    isCurrent: row.id === currentId,
  }))
}

/**
 * Revokes one session.
 *
 * Scoped by user_id in the WHERE clause rather than checked beforehand, so a
 * guessed or stolen session id cannot be used to sign somebody else out.
 */
export async function revokeSession(userId: string, sessionId: string): Promise<boolean> {
  const rows = await query<{ id: string }>(
    `DELETE FROM auth.session WHERE id = $1 AND user_id = $2 RETURNING id`,
    [sessionId, userId]
  )
  return rows.length > 0
}

/** Used when an admin bans or deletes an account. */
export async function revokeAllSessions(userId: string): Promise<void> {
  await query(`DELETE FROM auth.session WHERE user_id = $1`, [userId])
}

/**
 * Permanently removes the auth record. Irreversible.
 *
 * auth.session and auth.verification_token reference auth.users ON DELETE
 * CASCADE, so sessions and unredeemed reset links cannot outlive the account.
 */
export async function deleteAuthUser(userId: string): Promise<void> {
  await query(`DELETE FROM auth.users WHERE id = $1`, [userId])
}

export async function getUserById(userId: string): Promise<SessionUser | null> {
  const row = await queryOne<UserRow>(`${USER_SELECT} WHERE u.id = $1 LIMIT 1`, [userId])
  return row ? toSessionUser(row) : null
}

/** Opportunistic housekeeping. Expired rows are already rejected on read. */
export async function pruneExpired(): Promise<void> {
  await query('SELECT auth.prune_expired()')
}

// ============================================
// VERIFICATION TOKENS
// ============================================

/** Reset links are short-lived; email confirmation can afford to be patient. */
const RESET_TTL_MINUTES = 30
const VERIFY_TTL_HOURS = 24

type TokenPurpose = 'password_reset' | 'email_verify'

async function issueToken(
  userId: string,
  purpose: TokenPurpose,
  expiresAt: Date
): Promise<string> {
  const { token, hash } = createVerificationToken()

  // Invalidate outstanding tokens of the same purpose. Without this, requesting a
  // second reset link leaves the first one live, so an attacker who saw the older
  // email keeps a working key.
  await query(
    `UPDATE auth.verification_token
        SET consumed_at = NOW()
      WHERE user_id = $1 AND purpose = $2 AND consumed_at IS NULL`,
    [userId, purpose]
  )

  await query(
    `INSERT INTO auth.verification_token (id, user_id, purpose, expires_at)
     VALUES ($1, $2, $3, $4)`,
    [hash, userId, purpose, expiresAt]
  )

  return token
}

/**
 * Redeems a token, atomically.
 *
 * The UPDATE ... WHERE consumed_at IS NULL RETURNING pattern is what makes it
 * single-use: two simultaneous requests race on the same row and only one comes
 * back with a result.
 */
async function consumeToken(token: string, purpose: TokenPurpose): Promise<string | null> {
  const row = await queryOne<{ user_id: string }>(
    `UPDATE auth.verification_token
        SET consumed_at = NOW()
      WHERE id = $1
        AND purpose = $2
        AND consumed_at IS NULL
        AND expires_at > NOW()
      RETURNING user_id`,
    [hashToken(token), purpose]
  )

  return row?.user_id ?? null
}

/**
 * Starts a password reset.
 *
 * Returns null when the address has no account, and the caller must still answer
 * "check your email" in that case: any difference in the response turns this into
 * a way to enumerate registered addresses.
 */
export async function issuePasswordReset(
  email: string
): Promise<{ token: string; email: string; fullName: string | null } | null> {
  const row = await queryOne<{ id: string; email: string; full_name: string | null }>(
    `SELECT u.id, u.email, p.display_name AS full_name
       FROM auth.users u
       LEFT JOIN user_profile p ON p.user_id = u.id
      WHERE lower(u.email) = $1
      LIMIT 1`,
    [email.trim().toLowerCase()]
  )

  if (!row) return null

  const expiresAt = new Date(Date.now() + RESET_TTL_MINUTES * 60_000)
  const token = await issueToken(row.id, 'password_reset', expiresAt)

  return { token, email: row.email, fullName: row.full_name }
}

/**
 * Completes a password reset.
 *
 * Every existing session is destroyed, including the attacker's if the reset was
 * triggered because the account was already compromised. That is the entire point
 * of a reset, and it is the step Supabase's flow left to configuration.
 */
export async function completePasswordReset(
  token: string,
  newPassword: string
): Promise<AuthResult<{ userId: string }>> {
  if (newPassword.length < 10) return { success: false, error: 'weak_password' }

  const userId = await consumeToken(token, 'password_reset')
  if (!userId) return { success: false, error: 'invalid_credentials' }

  const hash = await hashPassword(newPassword)

  await query(
    `UPDATE auth.users
        SET encrypted_password = $2,
            password_algorithm = 'scrypt',
            failed_login_count = 0,
            locked_until = NULL,
            updated_at = NOW()
      WHERE id = $1`,
    [userId, hash]
  )

  await query(`DELETE FROM auth.session WHERE user_id = $1`, [userId])

  return { success: true, data: { userId } }
}

/**
 * Changes the password of a signed-in user.
 *
 * The current password is required even though the session already proves who
 * this is. Session-only authorisation would let anyone who finds an unlocked
 * browser change the password and lock the owner out permanently.
 */
export async function changePassword(
  userId: string,
  currentPassword: string,
  newPassword: string
): Promise<AuthResult<null>> {
  if (newPassword.length < 10) return { success: false, error: 'weak_password' }

  const row = await queryOne<{ encrypted_password: string | null; password_algorithm: PasswordAlgorithm | null }>(
    `SELECT encrypted_password, password_algorithm FROM auth.users WHERE id = $1`,
    [userId]
  )
  if (!row) return { success: false, error: 'invalid_credentials' }

  // A Google-only account has no password to verify. Requiring one would make it
  // impossible to ever add a password, so the session alone authorises the first
  // one. Every subsequent change goes down the verification path below.
  if (row.encrypted_password !== null) {
    const { valid } = await verifyPassword(
      currentPassword,
      row.encrypted_password,
      row.password_algorithm ?? 'scrypt'
    )
    if (!valid) return { success: false, error: 'invalid_credentials' }
  }

  const hash = await hashPassword(newPassword)
  await query(
    `UPDATE auth.users
        SET encrypted_password = $2, password_algorithm = 'scrypt', updated_at = NOW()
      WHERE id = $1`,
    [userId, hash]
  )

  return { success: true, data: null }
}

export async function issueEmailVerification(
  userId: string
): Promise<{ token: string; email: string } | null> {
  const row = await queryOne<{ email: string; email_confirmed_at: Date | null }>(
    `SELECT email, email_confirmed_at FROM auth.users WHERE id = $1`,
    [userId]
  )

  // Already confirmed: nothing to send, and re-issuing would be a free way to
  // have this server mail an arbitrary address on request.
  if (!row || row.email_confirmed_at) return null

  const expiresAt = new Date(Date.now() + VERIFY_TTL_HOURS * 3_600_000)
  const token = await issueToken(userId, 'email_verify', expiresAt)

  return { token, email: row.email }
}

export async function completeEmailVerification(token: string): Promise<boolean> {
  const userId = await consumeToken(token, 'email_verify')
  if (!userId) return false

  await query(
    `UPDATE auth.users SET email_confirmed_at = NOW(), updated_at = NOW()
      WHERE id = $1 AND email_confirmed_at IS NULL`,
    [userId]
  )

  return true
}
