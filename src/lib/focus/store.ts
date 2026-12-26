/**
 * The focus timer in the database. A session knows the moment it will be over, so it ends on time whether or not
 * anybody is looking. Server only.
 */

import { query, transaction } from '@/lib/db/pg'
import { addDays, type Day } from '@/lib/habits/day'
import type { Notice } from '@/lib/reminders/push'
import { notify } from '@/lib/reminders/store'
import type { FocusAnswer, Session, Timer } from './types'

interface Ended { accountId: string; habitId: string | null; minutes: number; endedAt: Date }

/** Which habits a session counts for. The same as `isTimed` in types.ts. */
const TIMED = `h.archived_at is null and (h.kind = 'yes_no' or h.unit ~* '^min')`

/**
 * Ends the sessions chosen by `where` and gives their habits what they earned, in one statement. Only the statement
 * that ends a session does this, so it can never count twice, whoever comes first.
 */
const END = (where: string) => `
  with ended as (
    update focus_session set status = 'done', focused_seconds = planned_minutes * 60, ended_at = ends_at, ends_at = null
     where status = 'running' and ${where}
    returning account_id, habit_id, day, planned_minutes, ended_at
  ), ticked as (
    insert into tick as t (account_id, habit_id, day, amount)
    select e.account_id, e.habit_id, e.day, case h.kind when 'yes_no' then 1 else e.planned_minutes end
      from ended e join habit h on h.account_id = e.account_id and h.id = e.habit_id where ${TIMED}
    on conflict (account_id, habit_id, day) do update set
      amount = case (select kind from habit where id = t.habit_id) when 'yes_no' then 1 else least(1000000, t.amount + excluded.amount) end,
      changed_at = greatest(t.changed_at, now())
  )
  select account_id as "accountId", habit_id as "habitId", planned_minutes as minutes, ended_at as "endedAt" from ended`

const END_MINE = END('account_id = $1 and ends_at <= now()')

export async function loadFocus(accountId: string, today: Day): Promise<FocusAnswer> {
  const ended = await query<Ended>(END_MINE, [accountId])
  const [timer] = await query<Timer>(
    `select id, habit_id as "habitId", planned_minutes as minutes, ends_at is null as paused,
            case when ends_at is null then (planned_minutes * 60 - focused_seconds) * 1000
                 else greatest(0, round(extract(epoch from ends_at - now()) * 1000))::int end as left
       from focus_session where account_id = $1 and status = 'running'`, [accountId]
  )
  const sessions = await query<Omit<Session, 'endedAt'> & { endedAt: Date }>(
    `select id, habit_id as "habitId", to_char(day, 'YYYY-MM-DD') as day, focused_seconds / 60 as minutes, status = 'done' as finished, ended_at as "endedAt"
       from focus_session where account_id = $1 and status <> 'running' order by ended_at desc limit 20`, [accountId]
  )
  const [sums] = await query<{ minutes: number; sessions: number; week: number; usual: number; sound: boolean }>(
    `select coalesce(sum(s.focused_seconds) filter (where s.day = $2), 0)::int / 60 as minutes,
            (count(*) filter (where s.day = $2))::int as sessions,
            coalesce(sum(s.focused_seconds), 0)::int / 60 as week,
            coalesce((select focus_minutes from profile where account_id = $1), 25) as usual,
            coalesce((select sound from profile where account_id = $1), true) as sound
       from focus_session s where s.account_id = $1 and s.status <> 'running' and s.day between $3 and $2`,
    [accountId, today, addDays(today, -6)]
  )
  const days = await loadFocusDays(accountId, addDays(today, -6))
  return {
    timer: timer ?? null,
    sessions: sessions.map((s) => ({ ...s, endedAt: s.endedAt.toISOString() })),
    today: { minutes: sums.minutes, sessions: sums.sessions },
    week: sums.week,
    days: days.map(({ day, minutes }) => ({ day, minutes })),
    usual: sums.usual,
    sound: sums.sound,
    ended: ended.length > 0,
  }
}

/** Starts counting. `busy` when a timer is running already, also on another device. */
export function startTimer(accountId: string, today: Day, minutes: number, habitId: string | null): Promise<'started' | 'busy' | 'no habit'> {
  return transaction(async (db) => {
    await db.query(END_MINE, [accountId])
    if (habitId) {
      const { rowCount } = await db.query(`select 1 from habit h where h.account_id = $1 and h.id = $2 and ${TIMED}`, [accountId, habitId])
      if (!rowCount) return 'no habit'
    }
    const { rowCount } = await db.query(
      `insert into focus_session (account_id, habit_id, day, planned_minutes, ends_at) values ($1, $2, $3, $4::int, now() + make_interval(mins => $4::int))
       on conflict (account_id) where status = 'running' do nothing`,
      [accountId, habitId, today, minutes]
    )
    if (!rowCount) return 'busy'
    await db.query('update profile set focus_minutes = $2 where account_id = $1 and focus_minutes <> $2', [accountId, minutes])
    return 'started'
  })
}

/** Nothing happens when it is over, paused already or gone. The answer of `loadFocus` tells the screen how it is. */
export async function pauseTimer(accountId: string, id: string): Promise<void> {
  await query(
    `update focus_session set ends_at = null,
       focused_seconds = greatest(0, planned_minutes * 60 - round(extract(epoch from ends_at - now())))::int
      where account_id = $1 and id = $2 and status = 'running' and ends_at > now()`,
    [accountId, id]
  )
}

/** Counts for the day it goes on, so a timer that was paused overnight belongs to the new day. */
export async function resumeTimer(accountId: string, id: string, today: Day): Promise<void> {
  await query(
    `update focus_session set ends_at = now() + make_interval(secs => planned_minutes * 60 - focused_seconds), day = $3
      where account_id = $1 and id = $2 and status = 'running' and ends_at is null`,
    [accountId, id, today]
  )
}

/** Ends it early. Whole minutes count, for a habit in minutes too. Less than one minute leaves nothing behind. */
export function stopTimer(accountId: string, id: string): Promise<void> {
  return transaction(async (db) => {
    await db.query(END_MINE, [accountId])
    const { rows: [stopped] } = await db.query<{ habitId: string | null; day: Day; minutes: number }>(
      `update focus_session set status = 'stopped', ended_at = now(), ends_at = null,
         focused_seconds = case when ends_at is null then focused_seconds
           else greatest(0, planned_minutes * 60 - ceil(extract(epoch from ends_at - now())))::int end
        where account_id = $1 and id = $2 and status = 'running'
       returning habit_id as "habitId", to_char(day, 'YYYY-MM-DD') as day, focused_seconds / 60 as minutes`,
      [accountId, id]
    )
    if (!stopped) return
    if (!stopped.minutes) await db.query('delete from focus_session where account_id = $1 and id = $2', [accountId, id])
    else if (stopped.habitId) {
      await db.query(
        `insert into tick as t (account_id, habit_id, day, amount)
         select h.account_id, h.id, $3::date, $4::int from habit h
          where h.account_id = $1 and h.id = $2 and h.kind = 'number' and ${TIMED}
         on conflict (account_id, habit_id, day) do update set
           amount = least(1000000, t.amount + excluded.amount), changed_at = greatest(t.changed_at, now())`,
        [accountId, stopped.habitId, stopped.day, stopped.minutes]
      )
    }
  })
}

/** An open app ends its own timer on the second. Only after this long does the server do it and send a notification. */
const GRACE = `interval '5 seconds'`

/** Ends every timer that is over and says so on the devices of its owner. Returns when to look again. */
export async function endDueTimers(): Promise<{ ended: number; next: Date | null }> {
  const ended = await query<Ended>(END(`ends_at <= now() - ${GRACE}`))
  const recent = ended.filter((e) => Date.now() - e.endedAt.getTime() < 3_600_000)
  if (recent.length) {
    const people = await query<{ id: string; habit: string | null }>(
      `select a.id, h.name as habit from unnest($1::uuid[], $2::uuid[]) e (account_id, habit_id)
         join account a on a.id = e.account_id join profile p on p.account_id = a.id left join habit h on h.id = e.habit_id
        where p.push_reminders and a.banned_at is null and a.delete_at is null`,
      [recent.map((e) => e.accountId), recent.map((e) => e.habitId)]
    )
    const minutes = new Map(recent.map((e) => [e.accountId, e.minutes]))
    await notify(new Map(people.map(({ id, habit }) => [id, noticeFor(minutes.get(id)!, habit)])))
  }
  const [{ next }] = await query<{ next: Date | null }>(`select min(ends_at) + ${GRACE} as next from focus_session where ends_at is not null`)
  return { ended: ended.length, next }
}

export const noticeFor = (minutes: number, habit: string | null): Notice => ({
  title: 'Your focus time is over',
  body: `${minutes} ${minutes === 1 ? 'minute' : 'minutes'}${habit ? ` for ${habit}` : ''}. Well done.`,
  tag: 'focus',
  page: '/focus',
})

/** Minutes for each day with a session, for the Insights page. */
export const loadFocusDays = (accountId: string, from: Day) =>
  query<{ day: Day; minutes: number; sessions: number }>(
    `select to_char(day, 'YYYY-MM-DD') as day, sum(focused_seconds)::int / 60 as minutes, count(*)::int as sessions
       from focus_session where account_id = $1 and status <> 'running' and day >= $2 group by day order by 1`,
    [accountId, from]
  )
