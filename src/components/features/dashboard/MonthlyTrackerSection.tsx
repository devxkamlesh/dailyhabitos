'use client'

import { useState } from 'react'
import { MonthlyHabitTracker } from '@/components/features/habits/MonthlyHabitTracker'

export function MonthlyTrackerSection() {
  const [currentMonth] = useState(() => {
    const now = new Date()
    return { year: now.getFullYear(), month: now.getMonth() + 1 }
  })

  return (
    <div className="rounded-2xl border border-border bg-card p-5">
      <MonthlyHabitTracker year={currentMonth.year} month={currentMonth.month} />
    </div>
  )
}
