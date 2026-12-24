/** Habits and ticks in the database. Every statement names the account, so nobody can reach another person's. */

import type { PoolClient } from 'pg'
import { query, transaction } from '@/lib/db/pg'
import { saveReminders } from '@/lib/reminders/store'
import { addDays, type Day } from './day'
import { dayResult, streaks, type ScheduleStep } from './rules'
import { packTicks, unpackHabit, type HabitData, type HabitInput, type HabitsAnswer, type TickChange } from './types'

export const MAX_HABITS = 100

type Row = Omit<HabitData, 'ticks'> & { amounts: Record<Day, number> | null }

/** Everything the screens need, in one go. Also writes down badges that were reached since the last time. */
export async function loadHabits(accountId: string, today: Day): Promise<HabitsAnswer> {
  const rows = await query<Row>(
    `select h.id, h.name, h.note, h.icon, h.color, h.group_name as "group", h.kind, h.unit,
            (select json_agg(json_build_object('startsOn', s.starts_on, 'weekdays', s.weekdays, 'target', s.target, 'paused', s.paused) order by s.starts_on)
               from habit_schedule s where s.account_id = h.account_id and s.habit_id = h.id) as schedule,
            coalesce((select json_agg(to_char(r.at, 'HH24:MI') order by r.at)
               from reminder r where r.account_id = h.account_id and r.habit_id = h.id), '[]') as reminders,
            (select json_object_agg(to_char(t.day, 'YYYY-MM-DD'), t.amount)
               from tick t where t.account_id = h.account_id and t.habit_id = h.id and t.amount > 0) as amounts
       from habit h
      where h.account_id = $1 and h.archived_at is null
      order by h.position, h.created_at, h.id`,
    [accountId]
  )
  const habits = rows.map(({ amounts, ...habit }) => ({ ...habit, schedule: habit.schedule ?? [], ticks: packTicks(amounts) }))

  const saved = await query<{ days: number; earned_on: Day }>(
    `select days, to_char(earned_on, 'YYYY-MM-DD') as earned_on from badge where account_id = $1`, [accountId]
  )
  const badges = new Map(saved.map((b) => [b.days, b.earned_on]))
  const fresh = [...streaks(habits.map(unpackHabit), today).reached].filter(([days]) => !badges.has(days))
  if (fresh.length) {
    await query(
      `insert into badge (account_id, days, earned_on)
       select $1::uuid, * from unnest($2::smallint[], $3::date[]) on conflict do nothing`,
      [accountId, fresh.map(([days]) => days), fresh.map(([, day]) => day)]
    )
    for (const [days, day] of fresh) badges.set(days, day)
  }
  return { accountId, loadedAt: Date.now(), today, habits, badges: [...badges].sort((a, b) => a[0] - b[0]) }
}

/** The first day may be in the past, for somebody who comes from paper, but not in the future. */
const firstDay = (input: HabitInput, today: Day) => (input.startsOn && input.startsOn < today ? input.startsOn : today)

/** False when that would be too many. */
export function createHabits(accountId: string, today: Day, inputs: readonly HabitInput[]): Promise<boolean> {
  return transaction(async (db) => {
    // The lock makes two requests at the same moment wait for each other, so places and the limit stay right.
    await db.query('select 1 from account where id = $1 for update', [accountId])
    const { rows: [now] } = await db.query<{ count: number; next: number }>(
      'select count(*)::int as count, coalesce(max(position) + 1, 0) as next from habit where account_id = $1', [accountId]
    )
    if (now.count + inputs.length > MAX_HABITS) return false
    for (const [i, input] of inputs.entries()) {
      const { rows: [habit] } = await db.query<{ id: string }>(
        `insert into habit (account_id, name, note, icon, color, group_name, kind, unit, position)
         values ($1, $2, $3, $4, $5, $6, $7, $8, $9) returning id`,
        [accountId, input.name, input.note, input.icon, input.color, input.group, input.kind, input.unit, now.next + i]
      )
      await saveStep(db, accountId, habit.id, { startsOn: firstDay(input, today), weekdays: input.weekdays, target: input.target })
      if (input.reminders?.length) await saveReminders(db, accountId, habit.id, input.reminders)
    }
    await db.query('update profile set onboarded_at = coalesce(onboarded_at, now()) where account_id = $1', [accountId])
    return true
  })
}

/** False when there is no such habit. A paused habit stays paused. */
export function updateHabit(accountId: string, id: string, today: Day, input: HabitInput): Promise<boolean> {
  return transaction(async (db) => {
    const { rowCount } = await db.query(
      `update habit set name = $3, note = $4, icon = $5, color = $6, group_name = $7, kind = $8, unit = $9
        where account_id = $1 and id = $2 and archived_at is null`,
      [accountId, id, input.name, input.note, input.icon, input.color, input.group, input.kind, input.unit]
    )
    if (!rowCount) return false
    if (input.startsOn) await moveStart(db, accountId, id, firstDay(input, today))
    await changeRules(db, accountId, id, today, { weekdays: input.weekdays, target: input.target })
    if (input.reminders) await saveReminders(db, accountId, id, input.reminders)
    return true
  })
}

export function pauseHabit(accountId: string, id: string, today: Day, paused: boolean): Promise<boolean> {
  return transaction(async (db) => {
    const { rowCount } = await db.query(
      'update habit set updated_at = now() where account_id = $1 and id = $2 and archived_at is null', [accountId, id]
    )
    if (!rowCount) return false
    await changeRules(db, accountId, id, today, { paused })
    return true
  })
}

export async function deleteHabit(accountId: string, id: string): Promise<boolean> {
  return (await query('delete from habit where account_id = $1 and id = $2 returning id', [accountId, id])).length > 0
}

export async function orderHabits(accountId: string, ids: readonly string[]): Promise<void> {
  await query(
    `update habit h set position = o.place from unnest($2::uuid[]) with ordinality o (id, place)
      where h.account_id = $1 and h.id = o.id`,
    [accountId, ids]
  )
}

/**
 * Saves ticks and says what is saved for each day now. A change made longer ago than the one that is already there
 * is ignored, so a phone that was without internet cannot undo what another device did since. Days of habits that
 * are gone are left out of the answer.
 */
export async function saveTicks(accountId: string, changes: readonly TickChange[]): Promise<{ habitId: string; day: Day; amount: number }[]> {
  // The last change to a day is the one that counts.
  const ticks = [...new Map(changes.map((c) => [`${c.habitId} ${c.day}`, c])).values()]
  if (!ticks.length) return []
  return query(
    `with sent as (
       select s.* from unnest($2::uuid[], $3::date[], $4::int[], $5::float8[]) s (habit_id, day, amount, ago)
         join habit h on h.account_id = $1 and h.id = s.habit_id and h.archived_at is null
     ), saved as (
       insert into tick as t (account_id, habit_id, day, amount, changed_at)
       select $1, habit_id, day, amount, now() - make_interval(secs => ago / 1000) from sent
       on conflict (account_id, habit_id, day) do update set amount = excluded.amount, changed_at = excluded.changed_at
         where t.changed_at <= excluded.changed_at
       returning t.habit_id, t.day, t.amount
     )
     select s.habit_id as "habitId", to_char(s.day, 'YYYY-MM-DD') as day, coalesce(saved.amount, t.amount) as amount
       from sent s
       left join saved on saved.habit_id = s.habit_id and saved.day = s.day
       left join tick t on t.account_id = $1 and t.habit_id = s.habit_id and t.day = s.day`,
    [accountId, ticks.map((t) => t.habitId), ticks.map((t) => t.day), ticks.map((t) => t.amount), ticks.map((t) => t.ago ?? 0)]
  )
}

/** Writes the note of a day, or removes it when it is empty. False when there is no such habit. */
export async function saveNote(accountId: string, habitId: string, day: Day, note: string): Promise<boolean> {
  // The time of the change belongs to the amount. A day with only a note has none yet, so any tick is newer.
  const rows = await query(
    `insert into tick (account_id, habit_id, day, amount, note, changed_at)
     select h.account_id, h.id, $3::date, 0, nullif($4, ''), 'epoch'
       from habit h where h.account_id = $1 and h.id = $2 and h.archived_at is null
     on conflict (account_id, habit_id, day) do update set note = excluded.note
     returning day`,
    [accountId, habitId, day, note]
  )
  return rows.length > 0
}

/** The notes of one habit, newest first. */
export function listNotes(accountId: string, habitId: string): Promise<{ day: Day; note: string }[]> {
  return query(
    `select to_char(day, 'YYYY-MM-DD') as day, note from tick
      where account_id = $1 and habit_id = $2 and note is not null order by tick.day desc limit 1000`,
    [accountId, habitId]
  )
}

const saveStep = (db: PoolClient, accountId: string, id: string, step: ScheduleStep) =>
  db.query(
    `insert into habit_schedule (account_id, habit_id, starts_on, weekdays, target, paused) values ($1, $2, $3, $4, $5, $6)
     on conflict (account_id, habit_id, starts_on) do update 
       set weekdays = excluded.weekdays, target = excluded.target, paused = excluded.paused`,
    [accountId, id, step.startsOn, step.weekdays, step.target, step.paused ?? false]
  )

const loadSteps = async (db: PoolClient, accountId: string, id: string) =>
  (await db.query<ScheduleStep>(
    `select to_char(starts_on, 'YYYY-MM-DD') as "startsOn", weekdays, target, paused from habit_schedule
      where account_id = $1 and habit_id = $2 order by starts_on`,
    [accountId, id]
  )).rows

/**
 * New rules count from today, so the past keeps the ones it was lived under. When today is already done and the
 * new rules would take that away, they count from tomorrow.
 */
async function changeRules(
  db: PoolClient, accountId: string, id: string, today: Day, change: Partial<Omit<ScheduleStep, 'startsOn'>>
) {
  const steps = await loadSteps(db, accountId, id)
  const { startsOn: _, ...latest } = steps[steps.length - 1]
  const next = { ...latest, ...change }
  const { rows: [tick] } = await db.query<{ amount: number }>(
    'select amount from tick where account_id = $1 and habit_id = $2 and day = $3', [accountId, id, today]
  )
  const amounts = new Map([[today, tick?.amount ?? 0]])
  const doneNow = dayResult({ schedule: steps, amounts }, today) === 'kept'
  const doneAfter = dayResult({ schedule: [{ startsOn: today, ...next }], amounts }, today) === 'kept'
  const startsOn = doneNow && !doneAfter ? addDays(today, 1) : today

  // An earlier change that was waiting for tomorrow is replaced by this one.
  await db.query('delete from habit_schedule where account_id = $1 and habit_id = $2 and starts_on > $3', [accountId, id, startsOn])
  const current = steps.filter((s) => s.startsOn <= startsOn).at(-1)
  if (current?.weekdays === next.weekdays && current.target === next.target && current.paused === next.paused) return
  await saveStep(db, accountId, id, { startsOn, ...next })
}

/** Moves the first day. Whatever rules held on the new first day are the first ones now. */
async function moveStart(db: PoolClient, accountId: string, id: string, startsOn: Day) {
  const steps = await loadSteps(db, accountId, id)
  if (!steps.length || steps[0].startsOn === startsOn) return
  const first = steps.filter((s) => s.startsOn <= startsOn).at(-1) ?? steps[0]
  await db.query(
    'delete from habit_schedule where account_id = $1 and habit_id = $2 and starts_on <= $3',
    [accountId, id, first.startsOn]
  )
  await saveStep(db, accountId, id, { ...first, startsOn })
}
