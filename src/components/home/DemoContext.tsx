'use client'

import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react'
import { LAST_DAY, SAMPLE_YEAR, countYear } from './year'

export const WATER_TARGET = 8
export const HABIT_COUNT = 3

interface DemoState {
  stretch: boolean
  read: boolean
  water: number
  setStretch: (done: boolean) => void
  setRead: (done: boolean) => void
  setWater: (glasses: number) => void
  /** Habits ticked today, out of HABIT_COUNT. */
  completed: number
  /** The sample year. Its last day is today, and is done once every habit is ticked. */
  days: boolean[]
  setDay: (index: number, done: boolean) => void
  edited: boolean
  reset: () => void
  streak: number
  longestStreak: number
  /** Share of the year done so far, 0-100. */
  kept: number
  focusMinutes: number
  addFocus: (minutes: number) => void
}

const DemoContext = createContext<DemoState | null>(null)

/** One sample account behind every card on the home page, so a tick in one place shows up in the others. */
export function DemoProvider({ children }: { children: ReactNode }) {
  const [stretch, setStretch] = useState(true)
  const [read, setRead] = useState(false)
  const [water, setWater] = useState(6)
  const [past, setPast] = useState(SAMPLE_YEAR)
  const [focusMinutes, setFocusMinutes] = useState(25)

  const completed = Number(stretch) + Number(read) + Number(water >= WATER_TARGET)
  const todayDone = completed === HABIT_COUNT

  const setDay = useCallback((index: number, done: boolean) => {
    if (index === LAST_DAY) {
      setStretch(done)
      setRead(done)
      setWater(done ? WATER_TARGET : 0)
      return
    }
    setPast((prev) => (prev[index] === done ? prev : prev.map((d, i) => (i === index ? done : d))))
  }, [])

  const reset = useCallback(() => setPast(SAMPLE_YEAR), [])
  const addFocus = useCallback((minutes: number) => setFocusMinutes((m) => m + minutes), [])

  const year = useMemo(() => {
    const days = past.map((d, i) => (i === LAST_DAY ? todayDone : d))
    // Today only counts once it is done. Until then it is not a miss.
    const counts = countYear(days).slice(0, todayDone ? LAST_DAY + 1 : LAST_DAY)
    const now = counts[counts.length - 1]
    return {
      days,
      streak: now.streak,
      kept: now.kept,
      longestStreak: Math.max(...counts.map((c) => c.streak)),
      edited: past.some((d, i) => d !== SAMPLE_YEAR[i]),
    }
  }, [past, todayDone])

  const value: DemoState = {
    stretch, read, water, setStretch, setRead, setWater, completed,
    ...year, setDay, reset, focusMinutes, addFocus,
  }

  return <DemoContext.Provider value={value}>{children}</DemoContext.Provider>
}

export function useDemo(): DemoState {
  const ctx = useContext(DemoContext)
  if (!ctx) throw new Error('useDemo must be used within DemoProvider')
  return ctx
}
