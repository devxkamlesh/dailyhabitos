'use client'

import { useEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'

/**
 * Keeps the server-rendered dashboard snapshot (XP/level, focus, stats, chart)
 * in sync after the user completes a habit or task from the dashboard itself.
 * HabitsList dispatches `habitUpdated`; TodayTasks dispatches `taskUpdated`.
 * We debounce and call router.refresh() to re-run the server data fetch.
 */
export function DashboardRefresher() {
  const router = useRouter()
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    const schedule = () => {
      if (timer.current) clearTimeout(timer.current)
      timer.current = setTimeout(() => router.refresh(), 800)
    }
    window.addEventListener('habitUpdated', schedule)
    window.addEventListener('taskUpdated', schedule)
    return () => {
      if (timer.current) clearTimeout(timer.current)
      window.removeEventListener('habitUpdated', schedule)
      window.removeEventListener('taskUpdated', schedule)
    }
  }, [router])

  return null
}
