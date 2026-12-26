'use client'

import { Check } from 'lucide-react'
import { useHabits } from '@/components/providers/HabitsProvider'
import type { Day } from '@/lib/habits/day'
import { isDone } from '@/lib/habits/rules'
import type { Habit } from '@/lib/habits/types'

/** One tap to tick, and one more to undo. `wholeRow` makes everything around it, up to the nearest `relative`, react too. */
export function TickButton({ habit, day, wholeRow }: { habit: Habit; day: Day; wholeRow?: boolean }) {
  const { toggle } = useHabits()
  const done = isDone(habit, day)
  return (
    <button
      type="button"
      onClick={() => toggle(habit, day)}
      aria-pressed={done}
      aria-label={`${habit.name}, done`}
      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full border-2 transition-all active:scale-90 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 ${
        wholeRow ? "after:absolute after:inset-0 after:content-['']" : ''
      } ${done ? 'border-accent-success bg-accent-success text-white' : 'border-foreground-muted/60 text-transparent hover:border-primary hover:text-primary/60'}`}
    >
      <Check className="h-5 w-5" strokeWidth={3} aria-hidden />
    </button>
  )
}
