import { addDays, dayToNumber, type Day } from './day'
import type { HabitHistory, ScheduleStep } from './rules'

export type HabitKind = 'yes_no' | 'number'

/** What a person fills in about a habit. */
export interface HabitInput {
  name: string
  note: string | null
  icon: string | null
  color: string | null
  group: string | null
  kind: HabitKind
  unit: string | null
  /** One bit for each weekday. See rules.ts. */
  weekdays: number
  target: number
  /** The first day it counts. Today when left out. */
  startsOn?: Day
  /** Times to be reminded at, such as "08:00". They stay as they are when left out. */
  reminders?: string[]
}

/** What was done on one day. */
export interface TickChange {
  habitId: string
  day: Day
  amount: number
  /** How many milliseconds ago it was ticked, for one that had to wait. Not a time, because phone clocks can be wrong. */
  ago?: number
}

/** Ticks as they travel: the first day, then one amount for every day after it. Years fit in a few kilobytes. */
export interface PackedTicks {
  from: Day
  amounts: number[]
}

/** A habit as the server sends it. */
export interface HabitData {
  id: string
  name: string
  note: string | null
  icon: string | null
  color: string | null
  group: string | null
  kind: HabitKind
  unit: string | null
  /** Oldest first. */
  schedule: ScheduleStep[]
  /** In order of time. */
  reminders: string[]
  ticks: PackedTicks | null
}

/** A habit as the screens use it. */
export type Habit = Omit<HabitData, 'ticks'> & HabitHistory

export interface HabitsAnswer {
  accountId: string
  /** Milliseconds since 1970, by the server's clock. */
  loadedAt: number
  today: Day
  habits: HabitData[]
  /** Badges kept for good, with the day each was earned. */
  badges: [days: number, earnedOn: Day][]
}

export function packTicks(amounts: Record<Day, number> | null): PackedTicks | null {
  const days = Object.keys(amounts ?? {}).sort()
  if (!amounts || !days.length) return null
  const [first, last] = [dayToNumber(days[0]), dayToNumber(days[days.length - 1])]
  const packed = new Array<number>(last - first + 1).fill(0)
  for (const day of days) packed[dayToNumber(day) - first] = amounts[day]
  return { from: days[0], amounts: packed }
}

export function unpackHabit({ ticks, ...habit }: HabitData): Habit {
  const amounts = new Map<Day, number>()
  ticks?.amounts.forEach((amount, i) => {
    if (amount) amounts.set(addDays(ticks.from, i), amount)
  })
  return { ...habit, amounts }
}

/** The way back, for keeping a copy on the device. */
export const packHabit = ({ amounts, ...habit }: Habit): HabitData => ({ ...habit, ticks: packTicks(Object.fromEntries(amounts)) })
