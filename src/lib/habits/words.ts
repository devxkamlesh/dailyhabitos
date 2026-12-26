/** Days and habits in words. The same on the server and in every browser, so a page never changes while it loads. */
import { addDays, dayToNumber, type Day } from './day'
import { EVERY_DAY, fromWeekdays, rulesOn, WEEKDAYS, WEEKENDS } from './rules'
import type { Habit } from './types'

export const WEEKDAY_NAMES = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'] as const

const format = (options: Intl.DateTimeFormatOptions) => {
  const formatter = new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', ...options })
  return (day: Day) => formatter.format(new Date(`${day}T00:00:00Z`))
}
/** Tue, Dec 22 */
export const shortDay = format({ weekday: 'short', month: 'short', day: 'numeric' })
/** Tuesday, December 22, 2026 */
export const longDay = format({ weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })
/** December 2026 */
export const monthName = format({ month: 'long', year: 'numeric' })
export const weekdayName = format({ weekday: 'short' })

export function dayName(day: Day, today: Day): string {
  if (day === today) return 'Today'
  if (day === addDays(today, -1)) return 'Yesterday'
  return shortDay(day)
}

/** "2026-12" for a day in December 2026. */
export const monthOf = (day: Day) => day.slice(0, 7)
export function addMonths(month: string, count: number): string {
  const n = Number(month.slice(0, 4)) * 12 + Number(month.slice(5)) - 1 + count
  return `${Math.floor(n / 12)}-${String((n % 12) + 1).padStart(2, '0')}`
}
/** Every day of a month, in order. */
export function daysOf(month: string): Day[] {
  const first = `${month}-01`
  const count = dayToNumber(`${addMonths(month, 1)}-01`) - dayToNumber(first)
  return Array.from({ length: count }, (_, i) => addDays(first, i))
}

export function daysInWords(weekdays: number): string {
  if (weekdays === EVERY_DAY) return 'Every day'
  if (weekdays === WEEKDAYS) return 'Weekdays'
  if (weekdays === WEEKENDS) return 'Weekends'
  const days = fromWeekdays(weekdays)
  return days.map((d) => (days.length === 1 ? `${WEEKDAY_NAMES[d]}s` : WEEKDAY_NAMES[d].slice(0, 3))).join(', ')
}

export const plural = (count: number, one: string, many = `${one}s`) => `${count.toLocaleString('en-US')} ${count === 1 ? one : many}`

/** The newest rules, also when they only start tomorrow. */
export const latestRules = (habit: Habit) => habit.schedule[habit.schedule.length - 1]
export const isPaused = (habit: Habit) => latestRules(habit).paused === true
export const firstDayOf = (habit: Habit): Day => habit.schedule[0].startsOn
/** The first day of the oldest habit, or today when there are none. */
export const firstDayOfAll = (habits: readonly Habit[], today: Day) => habits.map(firstDayOf).reduce((a, b) => (b < a ? b : a), today)
/** Whether it was there on a day: started, and not paused. */
export const isActiveOn = (habit: Habit, day: Day) => Boolean(rulesOn(habit, day)?.weekdays)
export const targetOn = (habit: Habit, day: Day) => rulesOn(habit, day)?.target ?? latestRules(habit).target

/** How much one press of plus adds: 1 for 8 glasses, 5 for 30 minutes, 1,000 for 10,000 steps. */
export const stepFor = (target: number): number =>
  [100_000, 50_000, 10_000, 5_000, 1_000, 500, 100, 50, 10, 5].find((step) => step * 6 <= target) ?? 1

/** 45 min, 2 h, 2 h 5 min */
export const hours = (minutes: number) => (minutes < 60 ? `${minutes} min` : `${Math.floor(minutes / 60)} h${minutes % 60 ? ` ${minutes % 60} min` : ''}`)
