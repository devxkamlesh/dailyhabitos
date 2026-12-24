/** What the Insights page counts. Everything comes from the rules in rules.ts, for the period that is looked at. */

import type { Mood } from '@/lib/journal/types'
import { addDays, dayToNumber, weekdayOfNumber, type Day } from './day'
import { scores, type Consistency, type HabitHistory } from './rules'
import type { Habit } from './types'
import { addMonths, firstDayOfAll, monthName, monthOf, shortDay } from './words'

/** The last 30 days, or whole weeks from Monday, or whole months. The week and the month of today are part of it. */
export const PERIODS = [
  { id: 'days', label: '30 days', before: 'the 30 days before' },
  { id: 'weeks', label: '12 weeks', before: 'the 12 weeks before' },
  { id: 'months', label: '12 months', before: 'the 12 months before' },
] as const
export type PeriodId = (typeof PERIODS)[number]['id']

/** One bar of a chart: a day, a week or a month. */
export interface Slice { from: Day; to: Day; /** Under the bar. */ label: string; /** In full. */ name: string }

const monthDay = (day: Day) => shortDay(day).split(', ')[1]
const mondayOf = (day: Day) => addDays(day, -weekdayOfNumber(dayToNumber(day)))

export function slicesOf(period: PeriodId, today: Day): Slice[] {
  if (period === 'days') {
    return Array.from({ length: 30 }, (_, i) => addDays(today, i - 29)).map((day) => ({ from: day, to: day, label: String(Number(day.slice(8))), name: shortDay(day) }))
  }
  if (period === 'weeks') {
    return Array.from({ length: 12 }, (_, i) => addDays(mondayOf(today), (i - 11) * 7)).map((from) => {
      const to = addDays(from, 6)
      return { from, to, label: monthDay(from), name: `${monthDay(from)} to ${monthDay(to)}` }
    })
  }
  return Array.from({ length: 12 }, (_, i) => addMonths(monthOf(today), i - 11)).map((month) => {
    const from = `${month}-01`
    return { from, to: addDays(`${addMonths(month, 1)}-01`, -1), label: monthName(from).slice(0, 3), name: monthName(from) }
  })
}

const NOTHING: Consistency = { done: 0, due: 0, percent: null }
const total = (habits: readonly HabitHistory[], from: Day, to: Day, today: Day) => scores(habits, { from, to, today }, () => 0).get(0) ?? NOTHING

export interface FocusDay { day: Day; minutes: number; sessions: number }
export interface MoodDay { day: Day; mood: Mood }

export function insights(habits: readonly Habit[], today: Day, period: PeriodId, focus: readonly FocusDay[], moods: readonly MoodDay[]) {
  const slices = slicesOf(period, today)
  const from = slices[0].from
  const range = { from, to: today, today }
  const bySlice = <T,>(count: (slice: Slice) => T) => slices.map((slice) => ({ ...slice, ...count(slice) }))

  const beforeFrom = period === 'days' ? addDays(from, -30) : period === 'weeks' ? addDays(from, -84) : `${addMonths(monthOf(from), -12)}-01`
  // Only when the habits were there for all of that time. Otherwise it would compare a year with one week.
  const before = firstDayOfAll(habits, today) <= beforeFrom ? total(habits, beforeFrom, addDays(from, -1), today) : NOTHING

  const weekdays = scores(habits, range, weekdayOfNumber)
  const moodOn = new Map(moods.map(({ day, mood }) => [dayToNumber(day), mood]))
  const byMood = scores(habits, range, (n) => moodOn.get(n) ?? null)
  const groups = [...new Set(habits.map((h) => h.group))]
  const inRange = focus.filter((f) => f.day >= from && f.day <= today)

  return {
    from,
    score: total(habits, from, today, today),
    before,
    bars: bySlice((s) => total(habits, s.from, s.to, today)),
    weekdays: Array.from({ length: 7 }, (_, weekday) => ({ weekday, ...(weekdays.get(weekday) ?? NOTHING) })),
    habits: habits.map((habit) => ({ habit, score: total([habit], from, today, today) })),
    groups: groups.length < 2 ? [] : groups.map((name) => ({ name, ...total(habits.filter((h) => h.group === name), from, today, today) })).filter((g) => g.due > 0),
    focus: {
      minutes: inRange.reduce((sum, f) => sum + f.minutes, 0),
      sessions: inRange.reduce((sum, f) => sum + f.sessions, 0),
      bars: bySlice((s) => ({ minutes: focus.filter((f) => f.day >= s.from && f.day <= s.to).reduce((sum, f) => sum + f.minutes, 0) })),
    },
    moods: ([5, 4, 3, 2, 1] as const).map((mood) => ({
      mood, days: moods.filter((m) => m.mood === mood && m.day >= from && m.day <= today).length, ...(byMood.get(mood) ?? NOTHING),
    })),
  }
}

/** The best and the hardest of some scores, or nothing when there is no difference to speak of. */
export function extremes<T extends Consistency>(list: readonly T[]): { best: T; hardest: T } | null {
  const share = (c: Consistency) => c.done / c.due
  const counted = list.filter((c) => c.due > 0)
  if (counted.length < 2) return null
  const best = counted.reduce((a, b) => (share(b) > share(a) ? b : a))
  const hardest = counted.reduce((a, b) => (share(b) < share(a) ? b : a))
  return best.percent === hardest.percent ? null : { best, hardest }
}

/** The first day that any period can show. */
export const firstDayShown = (today: Day): Day => slicesOf('months', today)[0].from
