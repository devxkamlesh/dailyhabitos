/**
 * The rules for streaks and scores, in one place. Everything is worked out from the schedule and the ticks and
 * never stored, so fixing any day puts every number right at once.
 *
 *  - Streak: due days in a row that were done. Rest days neither add nor break. Today does not break a streak
 *    until it is over.
 *  - Consistency: due days done, out of all due days. In the last 30 days, unless another time is chosen.
 *  - A changed schedule counts from its own first day. The past keeps the rules it had.
 */
import { STREAK_BADGES } from '@/lib/badges'
import { addDays, dayToNumber, numberToDay, weekdayOfNumber, type Day } from './day'

export const EVERY_DAY = 127
export const WEEKDAYS = 31
export const WEEKENDS = 96
export const CONSISTENCY_DAYS = 30

/** [0, 2, 4] (Monday, Wednesday, Friday) becomes 21, as the database keeps it. */
export const toWeekdays = (days: readonly number[]) => days.reduce((sum, d) => sum | (1 << d), 0)
export const fromWeekdays = (weekdays: number) => [0, 1, 2, 3, 4, 5, 6].filter((d) => weekdays & (1 << d))

export interface ScheduleStep {
  startsOn: Day
  weekdays: number
  target: number
  /** Due on no days until a later step starts it again. The days are kept for then. */
  paused?: boolean
}

export interface HabitHistory {
  schedule: readonly ScheduleStep[]
  /** How much was done, by day. A missing day is 0. */
  amounts: ReadonlyMap<Day, number>
}

/** `rest` when nothing was due, `kept` when everything due was done. */
export type DayResult = 'kept' | 'missed' | 'rest'

interface Step { start: number; weekdays: number; target: number }
interface Prepared { steps: Step[]; amounts: Map<number, number> }

// Kept for as long as the habit itself. A change always makes a new object, so an old answer is never used.
const cache = new WeakMap<HabitHistory, Prepared>()

function prepare(habit: HabitHistory): Prepared {
  const known = cache.get(habit)
  if (known) return known
  const prepared: Prepared = {
    steps: habit.schedule
      .map((s) => ({ start: dayToNumber(s.startsOn), weekdays: s.paused ? 0 : s.weekdays, target: s.target }))
      .sort((a, b) => b.start - a.start),
    amounts: new Map([...habit.amounts].map(([day, amount]) => [dayToNumber(day), amount])),
  }
  cache.set(habit, prepared)
  return prepared
}

function resultOn(habit: Prepared, n: number): DayResult {
  const step = habit.steps.find((s) => s.start <= n)
  if (!step || !(step.weekdays & (1 << weekdayOfNumber(n)))) return 'rest'
  return (habit.amounts.get(n) ?? 0) >= step.target ? 'kept' : 'missed'
}

function togetherOn(habits: readonly Prepared[], n: number): DayResult {
  let result: DayResult = 'rest'
  for (const habit of habits) {
    const one = resultOn(habit, n)
    if (one === 'missed') return 'missed'
    if (one === 'kept') result = 'kept'
  }
  return result
}

/** One habit on one day. */
export const dayResult = (habit: HabitHistory, day: Day): DayResult => resultOn(prepare(habit), dayToNumber(day))

/** The rules a habit had on a day, or nothing when it had not started yet. No weekdays while it was paused. */
export function rulesOn(habit: HabitHistory, day: Day): { weekdays: number; target: number } | undefined {
  const n = dayToNumber(day)
  return prepare(habit).steps.find((s) => s.start <= n)
}

/** Whether enough was done, also on a rest day. An extra tick on a rest day shows, but does not count. */
export const isDone = (habit: HabitHistory, day: Day): boolean =>
  (habit.amounts.get(day) ?? 0) >= (rulesOn(habit, day)?.target ?? Infinity)

/** How many of these habits were due on a day, and how many of those were done. */
export function dayCount(habits: readonly HabitHistory[], day: Day): { done: number; due: number } {
  const results = habits.map((habit) => dayResult(habit, day))
  return { done: results.filter((r) => r === 'kept').length, due: results.filter((r) => r !== 'rest').length }
}

/** Several habits on one day. It is kept when everything due was done. */
export const daySummary = (habits: readonly HabitHistory[], day: Day): DayResult =>
  togetherOn(habits.map(prepare), dayToNumber(day))

export interface Streaks {
  current: number
  longest: number
  /** The first day each badge length was reached, for badges reached so far. */
  reached: Map<number, Day>
}

/** Pass one habit for its own streak, or all of them for the streak of days where everything was done. */
export function streaks(habits: readonly HabitHistory[], today: Day): Streaks {
  const prepared = habits.map(prepare)
  const last = dayToNumber(today)
  const first = Math.min(...prepared.flatMap((h) => h.steps.map((s) => s.start)))
  const reached = new Map<number, Day>()
  let current = 0
  let longest = 0

  for (let n = first; n <= last; n++) {
    const result = togetherOn(prepared, n)
    if (result === 'kept') {
      current++
      longest = Math.max(longest, current)
      if (!reached.has(current) && STREAK_BADGES.some((b) => b.days === current)) {
        reached.set(current, numberToDay(n))
      }
    } else if (result === 'missed' && n < last) {
      current = 0
    }
  }
  return { current, longest, reached }
}

/** Days on which everything that was due was done, since the first habit began. */
export function fullDays(habits: readonly HabitHistory[], today: Day): number {
  const prepared = habits.map(prepare)
  const first = Math.min(...prepared.flatMap((h) => h.steps.map((s) => s.start)))
  let count = 0
  for (let n = first; n <= dayToNumber(today); n++) if (togetherOn(prepared, n) === 'kept') count++
  return count
}

export interface Consistency { done: number; due: number; /** 0 to 100, or null when nothing was due. */ percent: number | null }

/**
 * Each habit counts on each day it was due. Today counts once it is done; until then it is not a miss.
 * `groupOf` puts every day in a group, such as its weekday, and each group gets a score of its own.
 */
export function scores<K>(
  habits: readonly HabitHistory[], { from, to, today }: { from: Day; to: Day; today: Day }, groupOf: (day: number) => K
): Map<K, Consistency> {
  const [first, last, now] = [from, to, today].map(dayToNumber)
  const counts = new Map<K, { done: number; due: number }>()
  const prepared = habits.map(prepare)
  for (let n = first; n <= Math.min(last, now); n++) {
    const group = groupOf(n)
    const count = counts.get(group) ?? { done: 0, due: 0 }
    counts.set(group, count)
    for (const habit of prepared) {
      const result = resultOn(habit, n)
      if (result === 'rest' || (result === 'missed' && n === now)) continue
      count.due++
      if (result === 'kept') count.done++
    }
  }
  return new Map([...counts].map(([group, { done, due }]) => [group, { done, due, percent: due ? Math.round((done / due) * 100) : null }]))
}

/** The score of the days that end today. */
export function consistency(habits: readonly HabitHistory[], today: Day, days = CONSISTENCY_DAYS): Consistency {
  return scores(habits, { from: addDays(today, 1 - days), to: today, today }, () => 0).get(0) ?? { done: 0, due: 0, percent: null }
}
