'use client'

import { useEffect, useState } from 'react'

export type DemoHabit = { name: string; time: string; done: boolean; xp: number }

export type DemoData = {
  score: number
  todayPct: number
  weekPct: number
  goalsPct: number
  habitsPct: number
  xp: number
  level: number
  weeklyBars: number[] // 7 values, 0-100
  habits: DemoHabit[]
  habitsDone: number
  habitsTotal: number
  streak: number
  analyticsBars: { d: string; v: number }[]
  sparkline: number[] // 14 values
  bestDay: string
  avgCompletion: number
  focusWeekly: string
  reports: {
    weekly: { score: number; checkins: number; goals: string; focus: string }
    monthly: { score: number; checkins: number; goals: string; focus: string }
  }
}

/* ---- tiny seeded PRNG (mulberry32) for deterministic/algorithmic mode ---- */
function mulberry32(seed: number) {
  return function () {
    seed |= 0
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const ri = (rand: () => number, min: number, max: number) =>
  Math.floor(rand() * (max - min + 1)) + min
const avg = (arr: number[]) => Math.round(arr.reduce((a, b) => a + b, 0) / arr.length)
const clamp = (n: number, min = 0, max = 100) => Math.min(max, Math.max(min, n))

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
const HABIT_POOL: { name: string; time: string; xp: number }[] = [
  { name: 'Morning Meditation', time: '6:00 AM', xp: 15 },
  { name: 'Read 30 minutes', time: '7:00 AM', xp: 20 },
  { name: 'Exercise', time: '8:00 AM', xp: 25 },
  { name: 'Drink water', time: '10:00 AM', xp: 10 },
  { name: 'Walk 8k steps', time: '6:00 PM', xp: 20 },
  { name: 'Evening Journal', time: '9:00 PM', xp: 15 },
  { name: 'No screens after 10', time: '10:00 PM', xp: 15 },
]

/** Build a full demo dataset from a random source (seeded or Math.random) */
export function makeDemoData(rand: () => number): DemoData {
  // weekly bars: strong weekdays, lighter weekend, last day in-progress
  const weeklyBars = DAYS.map((_, i) =>
    i === 6 ? ri(rand, 10, 45) : i === 5 ? ri(rand, 35, 70) : ri(rand, 55, 100)
  )

  // pick 4 habits, randomize completion
  const pool = [...HABIT_POOL]
  const habits: DemoHabit[] = []
  for (let i = 0; i < 4 && pool.length; i++) {
    const idx = ri(rand, 0, pool.length - 1)
    const [h] = pool.splice(idx, 1)
    habits.push({ ...h, done: rand() > 0.32 })
  }
  // sort by time-ish (keep insertion but ensure at least one undone for realism)
  if (habits.every((h) => h.done)) habits[habits.length - 1].done = false

  const habitsDone = habits.filter((h) => h.done).length
  const habitsTotal = habits.length
  const todayPct = Math.round((habitsDone / habitsTotal) * 100)
  const weekPct = avg(weeklyBars)
  const score = clamp(weekPct + ri(rand, -4, 6))
  const habitsPct = clamp(weekPct + ri(rand, -3, 8))
  const goalsPct = clamp(ri(rand, 45, 85))

  const analyticsBars = DAYS.map((d, i) => ({ d, v: weeklyBars[i] }))
  const bestIdx = weeklyBars.indexOf(Math.max(...weeklyBars))

  const sparkline = Array.from({ length: 14 }, (_, i) => {
    const base = 35 + (i / 13) * 45 // gentle upward trend
    return clamp(Math.round(base + ri(rand, -12, 14)))
  })

  const focusH = ri(rand, 6, 12)
  const focusM = ri(rand, 0, 55)
  const monthFocusH = ri(rand, 28, 46)

  return {
    score,
    todayPct,
    weekPct,
    goalsPct,
    habitsPct,
    xp: ri(rand, 1800, 3200),
    level: ri(rand, 5, 12),
    weeklyBars,
    habits,
    habitsDone,
    habitsTotal,
    streak: ri(rand, 18, 64),
    analyticsBars,
    sparkline,
    bestDay: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'][bestIdx],
    avgCompletion: weekPct,
    focusWeekly: `${focusH}h ${String(focusM).padStart(2, '0')}m`,
    reports: {
      weekly: {
        score,
        checkins: ri(rand, 24, 38),
        goals: `${ri(rand, 2, 4)} / 4`,
        focus: `${focusH}h ${String(focusM).padStart(2, '0')}m`,
      },
      monthly: {
        score: clamp(score + ri(rand, -6, 4)),
        checkins: ri(rand, 110, 150),
        goals: `${ri(rand, 9, 13)} / 14`,
        focus: `${monthFocusH}h ${String(ri(rand, 0, 55)).padStart(2, '0')}m`,
      },
    },
  }
}

/** Deterministic dataset used for SSR + first client render (prevents hydration mismatch). */
export const DEFAULT_DEMO: DemoData = makeDemoData(mulberry32(42))

/**
 * Returns demo data that is stable for SSR/hydration, then refreshes to a
 * fresh randomized dataset on the client after mount (new values each refresh).
 */
export function useDemoData(): DemoData {
  const [data, setData] = useState<DemoData>(DEFAULT_DEMO)

  useEffect(() => {
    // new seed per page load -> different realistic data on every refresh
    setData(makeDemoData(mulberry32((Date.now() ^ (Math.random() * 1e9)) >>> 0)))
  }, [])

  return data
}
