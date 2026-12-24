'use client'

import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react'
import { STARTER_HABITS, isDayKept, isDue, isTicked, tickKey, type DemoHabit, type Ticks } from './habits'
import { LAST_DAY, SAMPLE_YEAR, countYear } from './year'

export const MAX_HABITS = 6

interface DemoState {
  habits: DemoHabit[]
  /** Habits due today, and how many of those are done. */
  due: number
  completed: number
  setValue: (id: number, value: number) => void
  addHabit: (habit: Omit<DemoHabit, 'id' | 'value' | 'since'>) => void
  removeHabit: (id: number) => void
  ticks: Ticks
  setTick: (habit: DemoHabit, day: number, done: boolean) => void
  /** The sample year. Its last day is today, and is kept once every habit due is done. */
  days: boolean[]
  setDay: (day: number, done: boolean) => void
  /** How many days count so far. Today only counts once it is done; until then it is not a miss. */
  counted: number
  edited: boolean
  reset: () => void
  streak: number
  longestStreak: number
  /** Share of the year kept so far, 0-100. */
  kept: number
  focusMinutes: number
  addFocus: (minutes: number) => void
}

const DemoContext = createContext<DemoState | null>(null)

/** One sample account behind every card on the home page, so a tick in one place shows up in the others. */
export function DemoProvider({ children }: { children: ReactNode }) {
  const [habits, setHabits] = useState(STARTER_HABITS)
  const [ticks, setTicks] = useState<Ticks>({})
  const [focusMinutes, setFocusMinutes] = useState(25)

  const setValue = useCallback((id: number, value: number) => {
    setHabits((prev) => prev.map((h) => (h.id === id ? { ...h, value: Math.max(0, Math.min(h.target, value)) } : h)))
  }, [])

  const setTick = useCallback((habit: DemoHabit, day: number, done: boolean) => {
    if (day === LAST_DAY) setValue(habit.id, done ? habit.target : 0)
    else setTicks((prev) => ({ ...prev, [tickKey(habit.id, day)]: done }))
  }, [setValue])

  const setDay = useCallback((day: number, done: boolean) => {
    if (day === LAST_DAY) {
      setHabits((prev) => prev.map((h) => (isDue(h, day) ? { ...h, value: done ? h.target : 0 } : h)))
      return
    }
    setTicks((prev) => {
      const next = { ...prev }
      for (const h of habits) if (isDue(h, day)) next[tickKey(h.id, day)] = done
      return next
    })
  }, [habits])

  const addHabit = useCallback((habit: Omit<DemoHabit, 'id' | 'value' | 'since'>) => {
    setHabits((prev) =>
      prev.length >= MAX_HABITS ? prev : [...prev, { ...habit, id: Math.max(...prev.map((h) => h.id)) + 1, value: 0, since: LAST_DAY }]
    )
  }, [])

  const removeHabit = useCallback((id: number) => setHabits((prev) => prev.filter((h) => h.id !== id)), [])
  const reset = useCallback(() => setTicks({}), [])
  const addFocus = useCallback((minutes: number) => setFocusMinutes((m) => m + minutes), [])

  const year = useMemo(() => {
    const days = SAMPLE_YEAR.map((_, day) => isDayKept(habits, day, ticks))
    const counted = days[LAST_DAY] ? LAST_DAY + 1 : LAST_DAY
    const counts = countYear(days).slice(0, counted)
    const now = counts[counts.length - 1]
    return {
      days,
      counted,
      streak: now.streak,
      kept: now.kept,
      longestStreak: Math.max(...counts.map((c) => c.streak)),
      edited: Object.entries(ticks).some(([key, done]) => {
        const [id, day] = key.split(':').map(Number)
        const habit = habits.find((h) => h.id === id)
        return habit !== undefined && isTicked(habit, day, {}) !== done
      }),
    }
  }, [habits, ticks])

  const dueToday = habits.filter((h) => isDue(h, LAST_DAY))
  const value: DemoState = {
    habits, ticks, ...year,
    due: dueToday.length,
    completed: dueToday.filter((h) => h.value >= h.target).length,
    setValue, addHabit, removeHabit, setTick, setDay, reset, focusMinutes, addFocus,
  }

  return <DemoContext.Provider value={value}>{children}</DemoContext.Provider>
}

export function useDemo(): DemoState {
  const ctx = useContext(DemoContext)
  if (!ctx) throw new Error('useDemo must be used within DemoProvider')
  return ctx
}
