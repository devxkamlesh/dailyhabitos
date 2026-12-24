'use client'

import { ChevronLeft, ChevronRight } from 'lucide-react'
import { addMonths, monthName } from '@/lib/habits/words'

const BUTTON = 'flex h-10 w-10 items-center justify-center rounded-xl text-foreground-muted transition-colors hover:bg-surface hover:text-foreground disabled:opacity-30'

/** `month`, `first` and `last` are written as 2026-12. */
export function MonthNav({ month, first, last, onChange }: { month: string; first: string; last: string; onChange: (month: string) => void }) {
  return (
    <div className="flex items-center">
      <button type="button" className={BUTTON} disabled={month <= first} onClick={() => onChange(addMonths(month, -1))} aria-label="Month before">
        <ChevronLeft className="h-5 w-5" aria-hidden />
      </button>
      <span className="min-w-[7.5rem] text-center text-sm font-medium text-foreground" aria-live="polite">{monthName(`${month}-01`)}</span>
      <button type="button" className={BUTTON} disabled={month >= last} onClick={() => onChange(addMonths(month, 1))} aria-label="Month after">
        <ChevronRight className="h-5 w-5" aria-hidden />
      </button>
    </div>
  )
}
