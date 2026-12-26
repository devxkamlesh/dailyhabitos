import type { Day } from '@/lib/habits/day'
import type { HabitKind } from '@/lib/habits/types'

export const DURATIONS = [15, 25, 45, 60] as const
export const MAX_MINUTES = 180

/** A timer that was started and is not over yet. */
export interface Timer {
  id: string
  habitId: string | null
  /** How long it was set for. */
  minutes: number
  /** Milliseconds, and not a time, because the clock of a phone can be wrong. */
  left: number
  paused: boolean
}

export interface Session {
  id: string
  habitId: string | null
  day: Day
  minutes: number
  /** False when it was stopped early. */
  finished: boolean
  endedAt: string
}

export interface FocusAnswer {
  timer: Timer | null
  /** The newest first. */
  sessions: Session[]
  today: { minutes: number; sessions: number }
  /** Minutes in the last seven days, today included. */
  week: number
  /** The same week by day. Days without a session are left out. */
  days: { day: Day; minutes: number }[]
  /** The length that was chosen last. */
  usual: number
  /** Whether to play a sound at the end. */
  sound: boolean
  /** A timer was over and has just been counted, so the habits may have changed. */
  ended: boolean
}

/** The minutes of a session count for these: habits in minutes get them added, and yes-or-no habits a tick. */
export const isTimed = (habit: { kind: HabitKind; unit: string | null }) => habit.kind === 'yes_no' || inMinutes(habit)
export const inMinutes = (habit: { kind: HabitKind; unit: string | null }) => habit.kind === 'number' && /^min/i.test(habit.unit ?? '')
