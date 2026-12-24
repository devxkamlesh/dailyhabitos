import {
  Activity, BedDouble, Bike, Brain, Droplets, Dumbbell, Footprints, GraduationCap, Guitar, Heart, Languages, Leaf, PenLine, Smartphone,
  type LucideIcon,
} from 'lucide-react'
import { LAST_DAY, SAMPLE_YEAR } from './year'

export const DAYS_OF_WEEK = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

export const SCHEDULES = [
  { value: 'daily', label: 'Every day' },
  { value: 'weekdays', label: 'Weekdays' },
  { value: 'weekends', label: 'Weekends' },
] as const
export type Schedule = (typeof SCHEDULES)[number]['value']

export interface DemoHabit {
  id: number
  name: string
  group: string
  icon: LucideIcon
  color: string
  schedule: Schedule
  /** Count up to this many. A yes-or-no habit has a target of 1 and no unit. */
  target: number
  unit?: string
  /** Counted so far today. */
  value: number
  /** First day of the sample year this habit existed on. */
  since: number
}

export const STARTER_HABITS: DemoHabit[] = [
  { id: 0, name: 'Morning stretch', group: 'Fitness', icon: Activity, color: '#22c55e', schedule: 'daily', target: 1, value: 1, since: 0 },
  { id: 1, name: 'Read ten pages', group: 'Learning', icon: GraduationCap, color: '#06b6d4', schedule: 'weekdays', target: 1, value: 0, since: 0 },
  { id: 2, name: 'Drink water', group: 'Health', icon: Heart, color: '#ef4444', schedule: 'daily', target: 8, unit: 'glasses', value: 6, since: 0 },
]

export const HABIT_ICONS: { label: string; icon: LucideIcon }[] = [
  { label: 'Walking', icon: Footprints },
  { label: 'Weights', icon: Dumbbell },
  { label: 'Bike', icon: Bike },
  { label: 'Water', icon: Droplets },
  { label: 'Sleep', icon: BedDouble },
  { label: 'Mind', icon: Brain },
  { label: 'Plant', icon: Leaf },
  { label: 'Writing', icon: PenLine },
  { label: 'Language', icon: Languages },
  { label: 'Music', icon: Guitar },
  { label: 'Phone', icon: Smartphone },
  { label: 'Heart', icon: Heart },
]

/** Ticks changed by the visitor, as `habitId:day`. Anything not in here follows the sample year. */
export type Ticks = Record<string, boolean>
export const tickKey = (habitId: number, day: number) => `${habitId}:${day}`

/** 0 is Monday. The sample year starts on a Thursday. */
export const weekdayOf = (day: number) => (day + 3) % 7

export function isDue(habit: DemoHabit, day: number): boolean {
  if (day < habit.since) return false
  const weekend = weekdayOf(day) >= 5
  return habit.schedule === 'daily' || (habit.schedule === 'weekends') === weekend
}

/** On a day the sample year missed, water always slipped, and sometimes the others too. */
function sampleTick(habit: DemoHabit, day: number): boolean {
  if (SAMPLE_YEAR[day]) return true
  return habit.id === 0 ? day % 2 === 0 : habit.id === 1 ? day % 3 === 0 : false
}

export function isTicked(habit: DemoHabit, day: number, ticks: Ticks): boolean {
  if (day === LAST_DAY) return habit.value >= habit.target
  return ticks[tickKey(habit.id, day)] ?? sampleTick(habit, day)
}

/** A day is kept when everything due that day was done. */
export function isDayKept(habits: DemoHabit[], day: number, ticks: Ticks): boolean {
  return habits.every((h) => !isDue(h, day) || isTicked(h, day, ticks))
}
