'use client'

import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react'
import { SAMPLE_YEAR, countYear, type DayCount } from './year'

interface YearState {
  days: boolean[]
  counts: DayCount[]
  edited: boolean
  setDay: (index: number, done: boolean) => void
  reset: () => void
}

const YearContext = createContext<YearState | null>(null)

/** Shared by the planner and the chart, so an edit in one redraws the other. */
export function YearProvider({ children }: { children: ReactNode }) {
  const [days, setDays] = useState(SAMPLE_YEAR)

  const setDay = useCallback((index: number, done: boolean) => {
    setDays((prev) => (prev[index] === done ? prev : prev.map((d, i) => (i === index ? done : d))))
  }, [])
  const reset = useCallback(() => setDays(SAMPLE_YEAR), [])

  const value = useMemo(
    () => ({
      days,
      counts: countYear(days),
      edited: days.some((d, i) => d !== SAMPLE_YEAR[i]),
      setDay,
      reset,
    }),
    [days, setDay, reset]
  )

  return <YearContext.Provider value={value}>{children}</YearContext.Provider>
}

export function useYear(): YearState {
  const ctx = useContext(YearContext)
  if (!ctx) throw new Error('useYear must be used within YearProvider')
  return ctx
}
