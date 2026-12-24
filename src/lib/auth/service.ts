/**
 * Accounts: signing up, logging in, sessions and the links sent by email. Server only.
 *
 * Two-step codes are in ./two-step and deleting an account is in ./deletion.
 */

import type { PoolClient } from 'pg'
import { isUniqueViolation, query, queryOne, transaction } from '@/lib/db/pg'
import { isTimeZone } from '@/lib/habits/day'
import { parseAvatar } from '@/lib/avatar'
import { hit } from '@/lib/middleware/rate-limit'
import type { AuthUser } from '@/types/api'
import { fakeVerify, hashPassword, verifyPassword } from './password'
import { buildCodeCookie, buildSessionCookie, createLinkToken, hashToken, readCodeCookie, SESSION_REFRESH_MS, sessionExpiry, verifySessionCookie } from './session'
import { checkCode, hasTwoStep } from './two-step'

export type SessionUser = AuthUser

export const MIN_PASSWORD_LENGTH = 10

export type AuthFailure =
  | 'wrong'
  | 'email_taken'
  | 'locked'
  | 'weak_password'
  | 'banned'
  /** The ten minutes to enter the two-step code are over. */
  | 'too_late'
  | 'too_many_tries'

type Failed = { ok: false; error: AuthFailure }
interface Cookie { value: string; expiresAt: number }

/** `needsCode` means the password was right, but nobody is logged in until the two-step code is too. */
export type SignInResult = { ok: true; needsCode: boolean; cookie: Cookie } | Failed

export interface Device {
  userAgent?: string | null
  ip?: string | null
}

const fail = (error: AuthFailure): Failed => ({ ok: false, error })
const normalEmail = (email: string) => email.trim().toLowerCase()

// ============================================
// WHO SOMEONE IS
// ============================================

const USER = `
  select a.id, a.email, a.email_verified_at, a.created_at, a.delete_at,
         p.name, p.avatar, p.time_zone, p.theme, ad.account_id is not null as is_admin
    from account a
    join profile p on p.account_id = a.id
    left join admin ad on ad.account_id = a.id`

interface UserRow {
  id: string
  email: string
  email_verified_at: Date | null
  created_at: Date
  delete_at: Date | null
  name: string
  avatar: string | null
  time_zone: string
  theme: AuthUser['theme']
  is_admin: boolean
}

function toUser(row: UserRow): SessionUser {
  return {
    id: row.id,
    email: row.email,
    fullName: row.name,
    avatar: parseAvatar(row.avatar),
    timeZone: row.time_zone,
    theme: row.theme,
    isAdmin: row.is_admin,
    emailVerified: row.email_verified_at !== null,
    createdAt: row.created_at.toISOString(),
    deleteAt: row.delete_at?.toISOString() ?? null,
  }
}

export async function getUserById(accountId: string): Promise<SessionUser | null> {
  const row = await queryOne<UserRow>(`${USER} where a.id = $1`, [accountId])
  return row && toUser(row)
}

// ============================================
// SIGNING UP
// ============================================

async function createAccount(
  client: PoolClient,
  input: { email: string; name: string; timeZone?: string | null; passwordHash?: string; googleId?: string }
): Promise<string> {
  const { rows: [account] } = await client.query<{ id: string }>(
    `insert into account (email, password_hash, google_id, email_verified_at)
     values ($1, $2, $3, case when $3::text is null then null else now() end) returning id`,
    [input.email, input.passwordHash ?? null, input.googleId ?? null]
  )
  const name = input.name.trim().slice(0, 80) || input.email.split('@')[0]
  const timeZone = input.timeZone && isTimeZone(input.timeZone) ? input.timeZone : 'UTC'
  await client.query('insert into profile (account_id, name, time_zone) values ($1, $2, $3)', [account.id, name, timeZone])
  return account.id
}

export async function signUp(
  input: { email: string; password: string; name: string; timeZone?: string | null },
  device: Device
): Promise<{ ok: true; accountId: string; cookie: Cookie } | Failed> {
  if (input.password.length < MIN_PASSWORD_LENGTH) return fail('weak_password')
  const passwordHash = await hashPassword(input.password)
  try {
    const accountId = await transaction((client) =>
      createAccount(client, { email: normalEmail(input.email), name: input.name, timeZone: input.timeZone, passwordHash })
    )
    return { ok: true, accountId, cookie: await createSession(accountId, device) }
  } catch (error) {
    // The database decides, so two sign-ups at the same moment cannot both win.
    if (isUniqueViolation(error)) return fail('email_taken')
    throw error
  }
}

// ============================================
// LOGGING IN
// ============================================

/** Five wrong passwords lock the account for 15 minutes. */
const MAX_FAILED_LOGINS = 5
const LOCK_MINUTES = 15

export async function signIn(input: { email: string; password: string }, device: Device): Promise<SignInResult> {
  const account = await queryOne<{ id: string; password_hash: string | null; banned: boolean; locked: boolean }>(
    `select id, password_hash, banned_at is not null as banned, coalesce(locked_until > now(), false) as locked
       from account where email = $1`,
    [normalEmail(input.email)]
  )
  if (!account) {
    await fakeVerify(input.password)
    return fail('wrong')
  }
  if (account.locked) return fail('locked')

  if (!(await verifyPassword(input.password, account.password_hash))) {
    // Counted by the database in one step, so guesses sent at the same moment are all counted.
    await query(
      `update account set
         locked_until  = case when failed_logins + 1 >= $2 then now() + make_interval(mins => $3) else locked_until end,
         failed_logins = case when failed_logins + 1 >= $2 then 0 else failed_logins + 1 end
       where id = $1`,
      [account.id, MAX_FAILED_LOGINS, LOCK_MINUTES]
    )
    return fail('wrong')
  }
  if (account.banned) return fail('banned')
  return passedFirstStep(account.id, device)
}

/** The password or Google was right. Logs in, or asks for the two-step code when the account has one. */
async function passedFirstStep(accountId: string, device: Device): Promise<SignInResult> {
  if (await hasTwoStep(accountId)) return { ok: true, needsCode: true, cookie: buildCodeCookie(accountId) }
  return logIn(accountId, device)
}

async function logIn(accountId: string, device: Device): Promise<SignInResult> {
  // Checks the lock again: another request may have set it while this one was checking the password.
  const account = await queryOne(
    `update account set failed_logins = 0, locked_until = null, last_login_at = now()
      where id = $1 and banned_at is null and (locked_until is null or locked_until <= now()) returning id`,
    [accountId]
  )
  if (!account) return fail('locked')
  return { ok: true, needsCode: false, cookie: await createSession(accountId, device) }
}

export async function signInWithCode(codeCookie: string | undefined, code: string, device: Device): Promise<SignInResult> {
  const accountId = readCodeCookie(codeCookie)
  if (!accountId) return fail('too_late')
  // Counted for the account and not the address, so changing address does not give more guesses.
  if (!(await hit(`code:${accountId}`, 10, 15 * 60)).allowed) return fail('too_many_tries')
  if (!(await checkCode(accountId, code))) return fail('wrong')
  return logIn(accountId, device)
}

/**
 * Logs in with an identity that Google has confirmed, making or connecting the account.
 *
 * Google's own id for the person decides, not the email: a company can give an address to somebody else.
 */
export async function signInWithGoogle(
  input: { googleId: string; email: string; emailVerified: boolean; name: string | null; timeZone?: string | null },
  device: Device
): Promise<SignInResult> {
  const find = () => queryOne<{ id: string; banned: boolean }>(
    'select id, banned_at is not null as banned from account where google_id = $1', [input.googleId]
  )
  let account = await find()
  if (!account) {
    // Without this check, anyone could make a Google account in someone else's name and walk in.
    if (!input.emailVerified) return fail('wrong')
    try {
      const connected = await transaction((client) => connectOrCreate(client, input))
      if (!connected) return fail('wrong')
    } catch (error) {
      // Two first logins at the same moment: the other one made the account, so use that.
      if (!isUniqueViolation(error)) throw error
    }
    account = await find()
  }
  if (!account) return fail('wrong')
  if (account.banned) return fail('banned')
  return passedFirstStep(account.id, device)
}

async function connectOrCreate(client: PoolClient, input: Parameters<typeof signInWithGoogle>[0]): Promise<boolean> {
  const email = normalEmail(input.email)
  const { rows: [existing] } = await client.query<{ id: string; google_id: string | null; verified: boolean }>(
    'select id, google_id, email_verified_at is not null as verified from account where email = $1 for update', [email]
  )
  if (!existing) {
    await createAccount(client, { email, name: input.name ?? '', timeZone: input.timeZone, googleId: input.googleId })
    return true
  }
  // The same person when two first logins arrive together. Anybody else is refused.
  if (existing.google_id) return existing.google_id === input.googleId
  await client.query('update account set google_id = $2 where id = $1', [existing.id, input.googleId])
  if (!existing.verified) await claimUnverified(client, existing.id, true)
  return true
}

/**
 * The first proof of who owns an email address. Until now, anyone could have signed up with it and waited for
 * the owner to arrive, so whatever they set up to get back in is removed.
 */
async function claimUnverified(client: PoolClient, accountId: string, removePassword: boolean): Promise<void> {
  await client.query(
    'update account set email_verified_at = now(), password_hash = case when $2 then null else password_hash end where id = $1',
    [accountId, removePassword]
  )
  await client.query('delete from session where account_id = $1', [accountId])
  await client.query('delete from two_step_login where account_id = $1', [accountId])
}

// ============================================
// SESSIONS
// ============================================

async function createSession(accountId: string, device: Device): Promise<Cookie> {
  const expiresAt = sessionExpiry()
  const { value, token } = buildSessionCookie(accountId, expiresAt)
  await query(
    `insert into session (id, account_id, expires_at, user_agent, ip) values ($1, $2, to_timestamp($3 / 1000.0), $4, $5)`,
    [hashToken(token), accountId, expiresAt, device.userAgent?.slice(0, 300) ?? null, device.ip?.slice(0, 60) ?? null]
  )
  return { value, expiresAt }
}

/** The id of a session is a hash, so it cannot be turned back into a login. */
export const sessionIdOf = (cookie: string | undefined) => {
  const parsed = verifySessionCookie(cookie)
  return parsed ? hashToken(parsed.token) : null
}

/** Reads the session from the database, so logging out on another device works at once. Banned accounts get null. */
export async function validateSession(cookie: string | undefined): Promise<SessionUser | null> {
  const id = sessionIdOf(cookie)
  if (!id) return null
  const row = await queryOne<UserRow & { seen: Date }>(
    `select u.*, s.last_seen_at as seen from session s join lateral (${USER} where a.id = s.account_id and a.banned_at is null) u on true
      where s.id = $1 and s.expires_at > now()`,
    [id]
  )
  if (!row) return null
  // At most one write an hour, however often the app is used.
  if (Date.now() - row.seen.getTime() > SESSION_REFRESH_MS) {
    await query('update session set last_seen_at = now(), expires_at = to_timestamp($2 / 1000.0) where id = $1', [id, sessionExpiry()])
  }
  return toUser(row)
}

export async function signOut(cookie: string | undefined): Promise<void> {
  await query('delete from session where id = $1', [sessionIdOf(cookie)])
}

export async function signOutEverywhereElse(accountId: string, keep: string | undefined): Promise<void> {
  await query('delete from session where account_id = $1 and id is distinct from $2', [accountId, sessionIdOf(keep)])
}

/** For an admin who bans someone or signs them out. */
export async function revokeAllSessions(accountId: string): Promise<void> {
  await query('delete from session where account_id = $1', [accountId])
}

export interface ActiveSession {
  /** Safe to show: it is a hash, and cannot be turned back into a login. */
  id: string
  createdAt: string
  lastSeenAt: string
  userAgent: string | null
  ip: string | null
  isCurrent: boolean
}

export async function listSessions(accountId: string, cookie: string | undefined): Promise<ActiveSession[]> {
  const current = sessionIdOf(cookie)
  const rows = await query<{ id: string; created_at: Date; last_seen_at: Date; user_agent: string | null; ip: string | null }>(
    `select id, created_at, last_seen_at, user_agent, ip from session
      where account_id = $1 and expires_at > now() order by id = $2 desc nulls last, last_seen_at desc`,
    [accountId, current]
  )
  return rows.map((row) => ({
    id: row.id,
    createdAt: row.created_at.toISOString(),
    lastSeenAt: row.last_seen_at.toISOString(),
    userAgent: row.user_agent,
    ip: row.ip,
    isCurrent: row.id === current,
  }))
}

export async function revokeSession(accountId: string, sessionId: string): Promise<boolean> {
  return (await queryOne('delete from session where id = $1 and account_id = $2 returning id', [sessionId, accountId])) !== null
}

// ============================================
// LINKS SENT BY EMAIL
// ============================================

const LINK_MINUTES = { reset_password: 30, verify_email: 24 * 60 }
type Purpose = keyof typeof LINK_MINUTES

/** Asking for a new link makes the older ones stop working. */
async function createLink(accountId: string, purpose: Purpose): Promise<string> {
  const { token, hash } = createLinkToken()
  await transaction(async (client) => {
    await client.query('delete from email_link where account_id = $1 and purpose = $2', [accountId, purpose])
    await client.query(
      'insert into email_link (id, account_id, purpose, expires_at) values ($1, $2, $3, now() + make_interval(mins => $4))',
      [hash, accountId, purpose, LINK_MINUTES[purpose]]
    )
  })
  return token
}

/** Works once, even when the same link is opened twice at the same moment. */
async function redeemLink(client: PoolClient, token: string, purpose: Purpose): Promise<string | null> {
  const { rows: [link] } = await client.query<{ account_id: string }>(
    `update email_link set used_at = now()
      where id = $1 and purpose = $2 and used_at is null and expires_at > now() returning account_id`,
    [hashToken(token), purpose]
  )
  return link?.account_id ?? null
}

/** Null when no account has this email. The caller must give the same answer either way. */
export async function issuePasswordReset(email: string): Promise<{ token: string; email: string } | null> {
  const account = await queryOne<{ id: string; email: string }>(
    'select id, email from account where email = $1 and banned_at is null', [normalEmail(email)]
  )
  // Stops somebody from filling a stranger's inbox.
  if (!account || !(await hit(`reset:${account.id}`, 3, 60 * 60)).allowed) return null
  return { token: await createLink(account.id, 'reset_password'), email: account.email }
}

/** Sets the new password and logs out every device, including one that someone else may be using. */
export async function completePasswordReset(token: string, password: string): Promise<{ ok: true; email: string } | Failed> {
  if (password.length < MIN_PASSWORD_LENGTH) return fail('weak_password')
  const passwordHash = await hashPassword(password)
  return transaction(async (client) => {
    const accountId = await redeemLink(client, token, 'reset_password')
    if (!accountId) return fail('wrong')
    const { rows: [before] } = await client.query<{ email: string; verified: boolean }>(
      'select email, email_verified_at is not null as verified from account where id = $1 for update', [accountId]
    )
    // Opening the link proves the address is theirs.
    if (!before.verified) await claimUnverified(client, accountId, false)
    await client.query('update account set password_hash = $2, failed_logins = 0, locked_until = null where id = $1', [accountId, passwordHash])
    await client.query('delete from session where account_id = $1', [accountId])
    return { ok: true, email: before.email }
  })
}

/** Null when the address is already confirmed. */
export async function issueEmailVerification(accountId: string): Promise<{ token: string; email: string } | null> {
  const account = await queryOne<{ email: string }>('select email from account where id = $1 and email_verified_at is null', [accountId])
  return account && { token: await createLink(accountId, 'verify_email'), email: account.email }
}

export async function completeEmailVerification(token: string): Promise<boolean> {
  return transaction(async (client) => {
    const accountId = await redeemLink(client, token, 'verify_email')
    if (accountId) {
      await client.query('update account set email_verified_at = coalesce(email_verified_at, now()) where id = $1', [accountId])
      return true
    }
    // Opening the same link again is not a problem worth an error message.
    const { rows } = await client.query(
      `select 1 from email_link l join account a on a.id = l.account_id
        where l.id = $1 and l.purpose = 'verify_email' and l.used_at is not null and a.email_verified_at is not null`,
      [hashToken(token)]
    )
    return rows.length > 0
  })
}

// ============================================
// CHANGING THE PASSWORD, AND PROVING WHO YOU ARE
// ============================================

export async function loginMethods(accountId: string): Promise<{ password: boolean; google: boolean }> {
  const row = await queryOne<{ password: boolean; google: boolean }>(
    'select password_hash is not null as password, google_id is not null as google from account where id = $1', [accountId]
  )
  return row ?? { password: false, google: false }
}

/**
 * Asked before anything that could lock the owner out, because a session alone may just be an unlocked laptop.
 * An account that only uses Google has no password, so it types its own email address instead.
 */
export async function confirmIdentity(accountId: string, answer: string): Promise<boolean> {
  const row = await queryOne<{ email: string; password_hash: string | null }>(
    'select email, password_hash from account where id = $1', [accountId]
  )
  if (!row) return false
  return row.password_hash ? verifyPassword(answer, row.password_hash) : normalEmail(answer) === row.email
}

/** Also sets the first password of an account that only uses Google. Every other device is logged out. */
export async function changePassword(
  accountId: string, current: string, next: string, keepCookie: string | undefined
): Promise<{ ok: true } | Failed> {
  if (next.length < MIN_PASSWORD_LENGTH) return fail('weak_password')
  const { password } = await loginMethods(accountId)
  if (password && !(await confirmIdentity(accountId, current))) return fail('wrong')
  await query('update account set password_hash = $2 where id = $1', [accountId, await hashPassword(next)])
  await query(`delete from email_link where account_id = $1 and purpose = 'reset_password'`, [accountId])
  await signOutEverywhereElse(accountId, keepCookie)
  return { ok: true }
}
