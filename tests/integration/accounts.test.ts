/**
 * Accounts from signing up to being deleted, against the real tables in a throwaway database in memory.
 * Never touches DATABASE_URL from .env.local.
 */
import type { ChildProcess } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import { Secret, TOTP } from 'otpauth'
import { cancelDeletion, deleteDueAccounts, removeExpired, scheduleDeletion } from '@/lib/auth/deletion'
import { exportEverything, exportTicksCsv } from '@/lib/auth/export'
import * as accounts from '@/lib/auth/service'
import * as twoStep from '@/lib/auth/two-step'
import { getPool, query, queryOne } from '@/lib/db/pg'
import { startDatabase } from './start-database'

let server: ChildProcess
const device = { userAgent: 'Test', ip: '127.0.0.1' }
const PASSWORD = 'correct horse battery'
const OTHER = 'another long password'

let people = 0
async function join(options: { timeZone?: string } = {}) {
  const email = `person${++people}@example.com`
  const result = await accounts.signUp({ email, password: PASSWORD, name: 'Asha Rao', ...options }, device)
  if (!result.ok) throw new Error(result.error)
  return { email, id: result.accountId, cookie: result.cookie.value }
}
const logIn = (email: string, password = PASSWORD) => accounts.signIn({ email, password }, device)
const google = (googleId: string, email: string, emailVerified = true) =>
  accounts.signInWithGoogle({ googleId, email, emailVerified, name: 'Asha Rao', timeZone: 'Asia/Kolkata' }, device)

beforeAll(async () => {
  process.env.SESSION_SECRET = randomBytes(32).toString('hex')
  process.env.TWO_FACTOR_ENCRYPTION_KEY = randomBytes(32).toString('base64')
  const started = await startDatabase()
  server = started.server
  process.env.DATABASE_URL = `${started.address}?sslmode=disable&pool_max=1`
}, 60_000)

afterAll(async () => {
  await getPool().end()
  server?.kill()
})

describe('signing up and logging in', () => {
  it('logs in at once, with the time zone of the browser', async () => {
    const { cookie, email } = await join({ timeZone: 'Asia/Kolkata' })
    expect(await accounts.validateSession(cookie)).toMatchObject({
      email, fullName: 'Asha Rao', timeZone: 'Asia/Kolkata', emailVerified: false, isAdmin: false, deleteAt: null,
    })
  })

  it('uses UTC when the browser sends something that is not a time zone', async () => {
    const { cookie } = await join({ timeZone: '+05:30' })
    expect((await accounts.validateSession(cookie))?.timeZone).toBe('UTC')
  })

  it('refuses a second account with the same email, also in capitals', async () => {
    const { email } = await join()
    const again = await accounts.signUp({ email: email.toUpperCase(), password: PASSWORD, name: 'X' }, device)
    expect(again).toEqual({ ok: false, error: 'email_taken' })
  })

  it('refuses a short password', async () => {
    const result = await accounts.signUp({ email: 'short@example.com', password: 'short', name: 'X' }, device)
    expect(result).toEqual({ ok: false, error: 'weak_password' })
  })

  it('gives the same answer for a wrong password and an unknown email', async () => {
    const { email } = await join()
    expect(await logIn(email, 'not the password')).toEqual({ ok: false, error: 'wrong' })
    expect(await logIn('nobody@example.com')).toEqual({ ok: false, error: 'wrong' })
    expect(await logIn(`  ${email.toUpperCase()} `)).toMatchObject({ ok: true, needsCode: false })
  })

  it('locks after five wrong passwords, also when they are sent at the same moment', async () => {
    const { email } = await join()
    await Promise.all(Array.from({ length: 5 }, () => logIn(email, 'not the password')))
    expect(await logIn(email)).toEqual({ ok: false, error: 'locked' })
  })

  it('keeps closed accounts out', async () => {
    const { id, email, cookie } = await join()
    await query('update account set banned_at = now() where id = $1', [id])
    expect(await logIn(email)).toEqual({ ok: false, error: 'banned' })
    expect(await accounts.validateSession(cookie)).toBeNull()
  })
})

describe('sessions', () => {
  it('stops working everywhere else when asked, and here on logging out', async () => {
    const { id, email, cookie } = await join()
    const second = await logIn(email)
    if (!second.ok) throw new Error()
    expect((await accounts.listSessions(id, cookie)).map((session) => session.isCurrent)).toEqual([true, false])

    await accounts.signOutEverywhereElse(id, cookie)
    expect(await accounts.validateSession(second.cookie.value)).toBeNull()
    expect(await accounts.validateSession(cookie)).not.toBeNull()

    await accounts.signOut(cookie)
    expect(await accounts.validateSession(cookie)).toBeNull()
  })

  it('cannot be ended by another account', async () => {
    const [a, b] = [await join(), await join()]
    const [session] = await accounts.listSessions(a.id, undefined)
    expect(await accounts.revokeSession(b.id, session.id)).toBe(false)
    expect(await accounts.validateSession(a.cookie)).not.toBeNull()
  })

  it('refuses a cookie that was changed', async () => {
    const [a, b] = [await join(), await join()]
    expect(await accounts.validateSession(a.cookie.replace(a.id, b.id))).toBeNull()
  })
})

describe('links sent by email', () => {
  it('resets the password once, and logs out every device', async () => {
    const { email, cookie } = await join()
    const link = await accounts.issuePasswordReset(email)
    expect(await accounts.completePasswordReset(link!.token, OTHER)).toEqual({ ok: true, email })
    expect(await accounts.validateSession(cookie)).toBeNull()
    expect(await logIn(email)).toEqual({ ok: false, error: 'wrong' })
    expect(await logIn(email, OTHER)).toMatchObject({ ok: true })
    expect(await accounts.completePasswordReset(link!.token, PASSWORD)).toEqual({ ok: false, error: 'wrong' })
  })

  it('opens a locked account', async () => {
    const { email } = await join()
    for (let i = 0; i < 5; i++) await logIn(email, 'not the password')
    const link = await accounts.issuePasswordReset(email)
    await accounts.completePasswordReset(link!.token, OTHER)
    expect(await logIn(email, OTHER)).toMatchObject({ ok: true })
  })

  it('does not accept an old, expired or different kind of link', async () => {
    const { id, email } = await join()
    const old = await accounts.issuePasswordReset(email)
    const latest = await accounts.issuePasswordReset(email)
    expect((await accounts.completePasswordReset(old!.token, OTHER)).ok).toBe(false)
    const verify = await accounts.issueEmailVerification(id)
    expect((await accounts.completePasswordReset(verify!.token, OTHER)).ok).toBe(false)
    await query('update email_link set expires_at = now() where account_id = $1', [id])
    expect((await accounts.completePasswordReset(latest!.token, OTHER)).ok).toBe(false)
  })

  it('sends at most three reset emails an hour, and none to strangers', async () => {
    const { email } = await join()
    for (let i = 0; i < 3; i++) expect(await accounts.issuePasswordReset(email)).not.toBeNull()
    expect(await accounts.issuePasswordReset(email)).toBeNull()
    expect(await accounts.issuePasswordReset('nobody@example.com')).toBeNull()
  })

  it('confirms the email, and does not mind the link being opened twice', async () => {
    const { id, cookie } = await join()
    const link = await accounts.issueEmailVerification(id)
    expect(await accounts.completeEmailVerification('made-up')).toBe(false)
    expect(await accounts.completeEmailVerification(link!.token)).toBe(true)
    expect(await accounts.completeEmailVerification(link!.token)).toBe(true)
    expect((await accounts.validateSession(cookie))?.emailVerified).toBe(true)
    expect(await accounts.issueEmailVerification(id)).toBeNull()
  })
})

describe('Google', () => {
  it('makes one account, also for two logins at the same moment', async () => {
    const results = await Promise.all([google('g1', 'g1@example.com'), google('g1', 'g1@example.com')])
    expect(results.map((result) => result.ok)).toEqual([true, true])
    expect(await query("select 1 from account where email = 'g1@example.com'")).toHaveLength(1)
  })

  it('refuses an address that Google has not confirmed', async () => {
    const { email } = await join()
    expect(await google('g2', email, false)).toEqual({ ok: false, error: 'wrong' })
    expect(await google('g2', 'new@example.com', false)).toEqual({ ok: false, error: 'wrong' })
  })

  it('connects to a confirmed account and keeps its password', async () => {
    const { id, email } = await join()
    await query('update account set email_verified_at = now() where id = $1', [id])
    expect(await google('g3', email)).toMatchObject({ ok: true })
    expect(await accounts.loginMethods(id)).toEqual({ password: true, google: true })
    expect(await google('g4', email)).toEqual({ ok: false, error: 'wrong' })
  })

  it('takes an unconfirmed account back from whoever signed up with the address', async () => {
    const stranger = await join()
    expect(await google('g5', stranger.email)).toMatchObject({ ok: true })
    expect(await accounts.validateSession(stranger.cookie)).toBeNull()
    expect(await logIn(stranger.email)).toEqual({ ok: false, error: 'wrong' })
  })

  it('confirms who they are by email address until there is a password', async () => {
    await google('g6', 'g6@example.com')
    const { id } = (await queryOne<{ id: string }>("select id from account where google_id = 'g6'"))!
    expect(await accounts.confirmIdentity(id, 'someone@example.com')).toBe(false)
    expect(await accounts.confirmIdentity(id, 'G6@example.com')).toBe(true)
    expect(await accounts.changePassword(id, '', PASSWORD, undefined)).toEqual({ ok: true })
    expect(await accounts.confirmIdentity(id, 'g6@example.com')).toBe(false)
    expect(await accounts.changePassword(id, 'g6@example.com', OTHER, undefined)).toEqual({ ok: false, error: 'wrong' })
  })
})

describe('two-step login', () => {
  /** The code the app shows now, or some steps of 30 seconds later. */
  const codeOf = (secret: string, steps = 0) =>
    new TOTP({ secret: Secret.fromBase32(secret) }).generate({ timestamp: Date.now() + steps * 30_000 })

  async function withTwoStep() {
    const person = await join()
    const { secret } = (await twoStep.startTwoStep(person.id, person.email))!
    const codes = (await twoStep.turnOnTwoStep(person.id, codeOf(secret, -1)))!
    return { ...person, secret, codes }
  }
  async function firstStep(email: string) {
    const result = await logIn(email)
    if (!result.ok || !result.needsCode) throw new Error('Expected to be asked for a code')
    return result.cookie.value
  }

  it('is not on until a working code was typed', async () => {
    const { id, email } = await join()
    await twoStep.startTwoStep(id, email)
    expect(await twoStep.turnOnTwoStep(id, '000000')).toBeNull()
    expect(await logIn(email)).toMatchObject({ ok: true, needsCode: false })
  })

  it('needs the code after the password, and the password alone opens nothing', async () => {
    const { email, secret } = await withTwoStep()
    const waiting = await firstStep(email)
    expect(await accounts.validateSession(waiting)).toBeNull()
    expect(await accounts.signInWithCode(waiting, 'wrong', device)).toEqual({ ok: false, error: 'wrong' })
    const code = codeOf(secret)
    expect(await accounts.signInWithCode(waiting, code, device)).toMatchObject({ ok: true, needsCode: false })
    expect(await accounts.signInWithCode(waiting, code, device)).toEqual({ ok: false, error: 'wrong' })
  })

  it('also asks after Google', async () => {
    const { id, email } = await withTwoStep()
    await query("update account set google_id = 'g7', email_verified_at = now() where id = $1", [id])
    expect(await google('g7', email)).toMatchObject({ ok: true, needsCode: true })
  })

  it('takes each backup code once, however it is typed', async () => {
    const { id, email, codes } = await withTwoStep()
    expect(codes).toHaveLength(10)
    const typed = codes[0].toLowerCase().replace('-', ' ')
    expect(await accounts.signInWithCode(await firstStep(email), typed, device)).toMatchObject({ ok: true })
    expect(await accounts.signInWithCode(await firstStep(email), typed, device)).toEqual({ ok: false, error: 'wrong' })
    expect(await twoStep.twoStepStatus(id)).toEqual({ on: true, backupCodesLeft: 9 })
  })

  it('stops guessing after ten tries, and a session is not accepted as the first step', async () => {
    const { email, cookie, codes } = await withTwoStep()
    const waiting = await firstStep(email)
    for (let i = 0; i < 10; i++) await accounts.signInWithCode(waiting, '000000', device)
    expect(await accounts.signInWithCode(waiting, codes[0], device)).toEqual({ ok: false, error: 'too_many_tries' })
    expect(await accounts.signInWithCode(cookie, codes[0], device)).toEqual({ ok: false, error: 'too_late' })
  })

  it('cannot be set up again over one that is on', async () => {
    const { id, email } = await withTwoStep()
    expect(await twoStep.startTwoStep(id, email)).toBeNull()
  })

  it('stays on after a password reset of a confirmed address', async () => {
    const { id, email } = await withTwoStep()
    await query('update account set email_verified_at = now() where id = $1', [id])
    const link = await accounts.issuePasswordReset(email)
    await accounts.completePasswordReset(link!.token, OTHER)
    expect(await logIn(email, OTHER)).toMatchObject({ needsCode: true })
  })
})

describe('leaving', () => {
  async function fill(id: string) {
    const habit = (await queryOne<{ id: string }>("insert into habit (account_id, name) values ($1, '=Read') returning id", [id]))!.id
    await query("insert into habit_schedule (account_id, habit_id, starts_on, weekdays) values ($1, $2, '2026-12-01', 3)", [id, habit])
    await query("insert into tick (account_id, habit_id, day, amount) values ($1, $2, '2026-12-01', 1)", [id, habit])
    await query("insert into journal_entry (account_id, day, mood, reflection) values ($1, '2026-12-01', 4, 'Good')", [id])
  }

  it('gives everything in the download, and no secrets', async () => {
    const { id, email } = await join()
    await fill(id)
    const data = await exportEverything(id)
    expect(data.account).toMatchObject({ email, name: 'Asha Rao' })
    expect(data.habits).toEqual([expect.objectContaining({
      name: '=Read',
      schedule: [expect.objectContaining({ from: '2026-12-01', weekdays: ['Monday', 'Tuesday'] })],
      ticks: [expect.objectContaining({ day: '2026-12-01' })],
    })])
    expect(data.journal).toEqual([expect.objectContaining({ day: '2026-12-01', reflection: 'Good' })])
    const { password_hash } = (await queryOne<{ password_hash: string }>('select password_hash from account where id = $1', [id]))!
    expect(JSON.stringify(data)).not.toContain(password_hash)
    expect(await exportTicksCsv(id)).toContain("2026-12-01,'=Read,1,")
  })

  it('waits 7 days, and can be stopped until then', async () => {
    const { id, cookie } = await join()
    const date = await scheduleDeletion(id)
    expect(Math.round((date.getTime() - Date.now()) / 86_400_000)).toBe(7)
    expect(await scheduleDeletion(id)).toEqual(date)
    expect(await deleteDueAccounts()).toEqual([])
    expect((await accounts.validateSession(cookie))?.deleteAt).toBe(date.toISOString())
    await cancelDeletion(id)
    expect((await accounts.validateSession(cookie))?.deleteAt).toBeNull()
  })

  it('then removes every row of that person, and nobody else', async () => {
    const [gone, stays] = [await join(), await join()]
    await fill(gone.id)
    await fill(stays.id)
    await query('update account set delete_at = now(), email_verified_at = now() where id = $1', [gone.id])
    expect(await deleteDueAccounts()).toEqual([gone.email])

    const tables = await query<{ name: string }>(
      "select table_name as name from information_schema.columns where column_name = 'account_id' and table_schema = 'public'"
    )
    expect(tables.length).toBeGreaterThan(8)
    for (const { name } of tables) {
      expect([name, await query(`select 1 from "${name}" where account_id = $1`, [gone.id])]).toEqual([name, []])
    }
    expect(await accounts.validateSession(gone.cookie)).toBeNull()
    expect(await accounts.validateSession(stays.cookie)).not.toBeNull()
    expect(await query('select 1 from tick where account_id = $1', [stays.id])).toHaveLength(1)
    // The address is free again.
    expect((await accounts.signUp({ email: gone.email, password: PASSWORD, name: 'X' }, device)).ok).toBe(true)
  })

  it('clears out what has expired', async () => {
    const { id, cookie } = await join()
    await query('update session set expires_at = now() where account_id = $1', [id])
    expect(await accounts.validateSession(cookie)).toBeNull()
    await removeExpired()
    expect(await query('select 1 from session where account_id = $1', [id])).toEqual([])
  })
})
