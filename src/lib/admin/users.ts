/**
 * Finding and helping people. Server only.
 *
 * It gives numbers and dates, and never what somebody wrote: no names of habits, no notes and no journal.
 */

import { query, queryOne, transaction } from '@/lib/db/pg'
import { parseAvatar, type Avatar } from '@/lib/avatar'
import type { Admin } from './access'
import { record } from './log'
import type { Role } from './roles'

export const PAGE = 50
export const SHOW = ['all', 'unconfirmed', 'admins', 'closed', 'leaving'] as const
export type Show = (typeof SHOW)[number]

export interface Person {
  id: string
  email: string
  name: string
  avatar: Avatar | null
  role: Role | null
  joinedAt: string
  /** When they last used Habitos, to within an hour. */
  seenAt: string | null
  confirmed: boolean
  closed: boolean
  deleteAt: string | null
}

interface Row {
  id: string; email: string; name: string; avatar: string | null; role: Role | null
  created_at: Date; seen_at: Date | null; email_verified_at: Date | null; banned_at: Date | null; delete_at: Date | null
}

const PERSON = `
  select a.id, a.email, p.name, p.avatar, ad.role, a.created_at, a.email_verified_at, a.banned_at, a.delete_at,
         greatest(a.last_login_at, (select max(s.last_seen_at) from session s where s.account_id = a.id)) as seen_at`
const FROM = 'from account a join profile p on p.account_id = a.id left join admin ad on ad.account_id = a.id'

const toPerson = (row: Row): Person => ({
  id: row.id,
  email: row.email,
  name: row.name,
  avatar: parseAvatar(row.avatar),
  role: row.role,
  joinedAt: row.created_at.toISOString(),
  seenAt: row.seen_at?.toISOString() ?? null,
  confirmed: row.email_verified_at !== null,
  closed: row.banned_at !== null,
  deleteAt: row.delete_at?.toISOString() ?? null,
})

/** The characters that mean something in LIKE are looked for as themselves. */
export const contains = (text: string) => `%${text.trim().replace(/[\\%_]/g, '\\$&')}%`
export const isId = (value: unknown): value is string => typeof value === 'string' && /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(value)

const FILTER: Record<Show, string> = {
  all: 'true',
  unconfirmed: 'a.email_verified_at is null',
  admins: 'ad.account_id is not null',
  closed: 'a.banned_at is not null',
  leaving: 'a.delete_at is not null',
}

/** Newest first. `after` is the last id of the page before: ids sort by age, so later pages are as quick as the first. */
export async function findPeople({ q = '', show = 'all', after }: { q?: string; show?: Show; after?: string }): Promise<{ people: Person[]; next: string | null }> {
  const rows = await query<Row>(
    `${PERSON} ${FROM}
      where ${FILTER[show]} and ($1 = '%%' or a.email ilike $1 or p.name ilike $1) and ($2::uuid is null or a.id < $2)
      order by a.id desc limit $3`,
    [contains(q), isId(after) ? after : null, PAGE + 1]
  )
  const people = rows.slice(0, PAGE).map(toPerson)
  return { people, next: rows.length > PAGE ? people[PAGE - 1].id : null }
}

/** How many there are of each, whatever is searched for. */
export async function countPeople(): Promise<Record<Show, number>> {
  const counts = SHOW.map((show) => `count(*) filter (where ${FILTER[show]})::int as ${show}`).join(', ')
  return (await queryOne<Record<Show, number>>(`select ${counts} from account a left join admin ad on ad.account_id = a.id`, []))!
}

export interface PersonDetails extends Person {
  closedReason: string | null
  timeZone: string
  password: boolean
  google: boolean
  twoStep: boolean
  /** Places where they are logged in now. */
  sessions: number
  notificationDevices: number
  habits: number
  daysTicked: number
  lastTick: string | null
  focusMinutes: number
  journalDays: number
  messages: { id: string; kind: string; at: string; answered: boolean }[]
}

export async function getPerson(id: string): Promise<PersonDetails | null> {
  if (!isId(id)) return null
  const row = await queryOne<Row & Omit<PersonDetails, keyof Person | 'messages'>>(
    `${PERSON}, a.ban_reason as "closedReason", p.time_zone as "timeZone", a.password_hash is not null as password, a.google_id is not null as google,
       exists (select 1 from two_step_login t where t.account_id = a.id and t.enabled_at is not null) as "twoStep",
       (select count(*)::int from session s where s.account_id = a.id and s.expires_at > now()) as sessions,
       (select count(*)::int from device d where d.account_id = a.id) as "notificationDevices",
       (select count(*)::int from habit h where h.account_id = a.id and h.archived_at is null) as habits,
       (select count(distinct t.day)::int from tick t where t.account_id = a.id and t.amount > 0) as "daysTicked",
       (select max(t.day)::text from tick t where t.account_id = a.id and t.amount > 0) as "lastTick",
       (select coalesce(sum(f.focused_seconds), 0)::int / 60 from focus_session f where f.account_id = a.id) as "focusMinutes",
       (select count(*)::int from journal_entry j where j.account_id = a.id) as "journalDays"
     ${FROM} where a.id = $1`,
    [id]
  )
  if (!row) return null
  const messages = await query<{ id: string; kind: string; created_at: Date; answered: boolean }>(
    `select id, kind, created_at, answered_at is not null as answered from message where account_id = $1 or lower(email) = $2 order by created_at desc limit 20`,
    [id, row.email]
  )
  const { closedReason, timeZone, password, google, twoStep, sessions, notificationDevices, habits, daysTicked, lastTick, focusMinutes, journalDays } = row
  return {
    ...toPerson(row),
    closedReason, timeZone, password, google, twoStep, sessions, notificationDevices, habits, daysTicked, lastTick, focusMinutes, journalDays,
    messages: messages.map((m) => ({ id: m.id, kind: m.kind, at: m.created_at.toISOString(), answered: m.answered })),
  }
}

export type Outcome = 'done' | 'missing' | 'is-admin' | 'yourself' | 'not-owner'

/** Only an owner may do something to another admin. */
export async function mayTouch(admin: Admin, id: string): Promise<Outcome> {
  const row = isId(id) ? await queryOne<{ role: Role | null }>('select ad.role from account a left join admin ad on ad.account_id = a.id where a.id = $1', [id]) : null
  if (!row) return 'missing'
  return row.role && admin.role !== 'owner' ? 'is-admin' : 'done'
}

/** Closes the account and logs it out everywhere. Nothing is deleted, and it can be opened again. */
export async function closeAccount(admin: Admin, id: string, reason: string): Promise<Outcome> {
  if (id === admin.id) return 'yourself'
  return transaction<Outcome>(async (client) => {
    // The lock keeps somebody from becoming an admin in between.
    const { rows: [account] } = await client.query('select 1 from account where id = $1 for update', [id])
    if (!account) return 'missing'
    const { rows: [role] } = await client.query('select 1 from admin where account_id = $1', [id])
    if (role) return 'is-admin'
    await client.query('update account set banned_at = coalesce(banned_at, now()), ban_reason = $2 where id = $1', [id, reason || null])
    await client.query('delete from session where account_id = $1', [id])
    await record(admin, 'Closed an account', `user:${id}`, reason ? { reason } : {}, client)
    return 'done'
  })
}

export async function openAccount(admin: Admin, id: string): Promise<Outcome> {
  return transaction<Outcome>(async (client) => {
    const { rowCount } = await client.query('update account set banned_at = null, ban_reason = null where id = $1 and banned_at is not null', [id])
    if (rowCount) await record(admin, 'Opened an account again', `user:${id}`, {}, client)
    return 'done'
  })
}

export async function logOutEverywhere(admin: Admin, id: string): Promise<Outcome> {
  return transaction<Outcome>(async (client) => {
    const { rowCount } = await client.query('delete from session where account_id = $1', [id])
    await record(admin, 'Logged somebody out everywhere', `user:${id}`, { devices: rowCount }, client)
    return 'done'
  })
}

/** `role` null takes the rights away. Nobody can change their own, and there is always an owner. */
export async function setRole(admin: Admin, id: string, role: Role | null): Promise<Outcome> {
  if (id === admin.id) return 'yourself'
  return transaction<Outcome>(async (client) => {
    // One change at a time, or two owners could remove each other at the same moment.
    await client.query('lock table admin in share row exclusive mode')
    const { rows: [me] } = await client.query(`select 1 from admin where account_id = $1 and role = 'owner'`, [admin.id])
    if (!me) return 'not-owner'
    const { rows: [account] } = await client.query('select banned_at from account where id = $1 for update', [id])
    if (!account || account.banned_at) return 'missing'
    if (role) {
      await client.query(
        'insert into admin (account_id, role, added_by) values ($1, $2, $3) on conflict (account_id) do update set role = excluded.role',
        [id, role, admin.id]
      )
    } else await client.query('delete from admin where account_id = $1', [id])
    await record(admin, role ? `Gave somebody the role ${role}` : 'Took admin rights away', `user:${id}`, {}, client)
    return 'done'
  })
}
