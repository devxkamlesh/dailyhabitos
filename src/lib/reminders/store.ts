/** Reminders and the devices they go to. Server only. */

import type { PoolClient } from 'pg'
import { query } from '@/lib/db/pg'
import { dayResult, type ScheduleStep } from '@/lib/habits/rules'
import { sendPush, type Notice, type PushAddress } from './push'
import { isQuiet } from './times'

const MAX_DEVICES = 10
/** After this many failures in a row a device is dropped. */
const MAX_FAILURES = 10
const BATCH = 500

/** Makes these the reminders of a habit. Those that stay keep their place in time. */
export async function saveReminders(db: PoolClient, accountId: string, habitId: string, times: readonly string[]): Promise<void> {
  await db.query('delete from reminder where account_id = $1 and habit_id = $2 and at <> all($3::time[])', [accountId, habitId, times])
  await db.query(
    `insert into reminder (account_id, habit_id, at, next_at)
     select p.account_id, $2, t.at, next_time(t.at, p.time_zone, now()) from profile p, unnest($3::time[]) t (at)
      where p.account_id = $1 on conflict do nothing`,
    [accountId, habitId, times]
  )
}

/** After moving to another time zone, eight o'clock is another moment. */
export async function moveReminders(accountId: string): Promise<void> {
  await query(
    `update reminder r set next_at = next_time(r.at, p.time_zone, now()) from profile p
      where r.account_id = $1 and p.account_id = r.account_id`,
    [accountId]
  )
}

export async function addDevice(accountId: string, sessionId: string, address: PushAddress, userAgent: string | null): Promise<void> {
  await query(
    `insert into device (account_id, session_id, endpoint, p256dh, auth, user_agent) values ($1, $2, $3, $4, $5, $6)
     on conflict (endpoint) do update set account_id = excluded.account_id, session_id = excluded.session_id,
       p256dh = excluded.p256dh, auth = excluded.auth, user_agent = excluded.user_agent, failures = 0`,
    [accountId, sessionId, address.endpoint, address.p256dh, address.auth, userAgent?.slice(0, 300) ?? null]
  )
  await query(
    `delete from device where id in (select id from device where account_id = $1
      order by greatest(last_sent_at, created_at) desc, id desc offset $2)`,
    [accountId, MAX_DEVICES]
  )
}

export async function removeDevice(accountId: string, endpoint: string): Promise<void> {
  await query('delete from device where account_id = $1 and endpoint = $2', [accountId, endpoint])
}

/** Sends a notice to every device of these accounts, a few at a time. Returns how many arrived at a push service. */
export async function notify(notices: ReadonlyMap<string, Notice>): Promise<number> {
  const devices = await query<PushAddress & { id: string; account_id: string }>(
    `select d.id, d.account_id, d.endpoint, d.p256dh, d.auth from device d join session s on s.id = d.session_id
      where d.account_id = any($1::uuid[]) and s.expires_at > now()`,
    [[...notices.keys()]]
  )
  const results: { id: string; result: 'sent' | 'gone' | 'failed' }[] = []
  for (let i = 0; i < devices.length; i += 20) {
    results.push(...await Promise.all(devices.slice(i, i + 20).map(async (device) =>
      ({ id: device.id, result: await sendPush(device, notices.get(device.account_id)!) }))))
  }
  const ids = (result: string) => results.filter((r) => r.result === result).map((r) => r.id)
  await query('update device set failures = 0, last_sent_at = now() where id = any($1::uuid[])', [ids('sent')])
  await query('update device set failures = failures + 1 where id = any($1::uuid[])', [ids('failed')])
  await query('delete from device where id = any($1::uuid[]) or failures >= $2', [ids('gone'), MAX_FAILURES])
  return ids('sent').length
}

interface DueRow {
  accountId: string
  habitId: string
  name: string
  kind: 'yes_no' | 'number'
  unit: string | null
  at: string
  day: string
  /** Switched on, and not so late that it makes no sense any more. */
  wanted: boolean
  quietFrom: string | null
  quietUntil: string | null
  step: ScheduleStep | null
  amount: number
}

/**
 * Sends the reminders whose time has come. Each is moved to its next day before anything is sent, so two servers
 * or a crash can never send one twice. Rest days, paused habits and habits that are already done stay silent.
 */
export async function sendDueReminders(now = new Date()): Promise<{ sent: number; next: Date | null }> {
  let sent = 0
  for (;;) {
    const rows = await query<DueRow>(
      `with due as (
         select account_id, habit_id, at, next_at from reminder where next_at <= $1 order by next_at limit ${BATCH} for update skip locked
       ), claimed as (
         update reminder r set next_at = next_time(r.at, p.time_zone, $1) from due d join profile p on p.account_id = d.account_id
          where r.account_id = d.account_id and r.habit_id = d.habit_id and r.at = d.at
         returning r.account_id, r.habit_id, r.at, d.next_at as due_at, (d.next_at at time zone p.time_zone)::date as day
       )
       select c.account_id as "accountId", c.habit_id as "habitId", h.name, h.kind, h.unit, to_char(c.at, 'HH24:MI') as at,
              to_char(c.day, 'YYYY-MM-DD') as day,
              p.push_reminders and a.banned_at is null and a.delete_at is null and h.archived_at is null
                and c.due_at > $1::timestamptz - interval '1 hour' as wanted,
              to_char(p.quiet_from, 'HH24:MI') as "quietFrom", to_char(p.quiet_until, 'HH24:MI') as "quietUntil",
              (select json_build_object('startsOn', s.starts_on, 'weekdays', s.weekdays, 'target', s.target, 'paused', s.paused)
                 from habit_schedule s where s.account_id = c.account_id and s.habit_id = c.habit_id and s.starts_on <= c.day
                order by s.starts_on desc limit 1) as step,
              coalesce(t.amount, 0) as amount
         from claimed c
         join account a on a.id = c.account_id
         join profile p on p.account_id = c.account_id
         join habit h on h.account_id = c.account_id and h.id = c.habit_id
         left join tick t on t.account_id = c.account_id and t.habit_id = c.habit_id and t.day = c.day
        order by h.position, h.created_at`,
      [now]
    )
    const people = new Map<string, DueRow[]>()
    for (const row of rows) {
      const quiet = row.quietFrom && row.quietUntil ? { from: row.quietFrom, until: row.quietUntil } : null
      if (!row.wanted || !row.step || isQuiet(row.at, quiet)) continue
      if (dayResult({ schedule: [row.step], amounts: new Map([[row.day, row.amount]]) }, row.day) !== 'missed') continue
      const habits = people.get(row.accountId) ?? []
      // The same habit can be due twice after a server was away for a while.
      if (!habits.some((h) => h.habitId === row.habitId)) people.set(row.accountId, [...habits, row])
    }
    if (people.size) sent += await notify(new Map([...people].map(([id, habits]) => [id, noticeFor(habits)])))
    if (rows.length < BATCH) break
  }
  const [{ next }] = await query<{ next: Date | null }>('select min(next_at) as next from reminder')
  return { sent, next }
}

/** One notification for everything that is due at the same moment. */
export function noticeFor(habits: readonly Pick<DueRow, 'accountId' | 'habitId' | 'name' | 'kind' | 'unit' | 'day' | 'amount' | 'step'>[]): Notice {
  const [first] = habits
  if (habits.length > 1) {
    const names = habits.map((h) => h.name)
    const more = names.length - 4
    return {
      title: `${habits.length} habits to do`,
      body: more > 0 ? `${names.slice(0, 4).join(', ')} and ${more} more` : names.join(', '),
      tag: `reminder-${first.day}`,
    }
  }
  const { accountId, habitId, day, amount, step, unit } = first
  if (first.kind === 'number') {
    return { title: first.name, body: `${amount} of ${step?.target} ${unit ?? ''}`.trim() + ' so far.', tag: `${habitId}-${day}` }
  }
  return { title: first.name, body: 'It is time. Tap to open Habitos.', tag: `${habitId}-${day}`, tick: { accountId, habitId, day } }
}
