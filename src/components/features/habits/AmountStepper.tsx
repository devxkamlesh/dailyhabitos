'use client'

import { Minus, Plus } from 'lucide-react'
import { useHabits } from '@/components/providers/HabitsProvider'
import type { Day } from '@/lib/habits/day'
import { isDone } from '@/lib/habits/rules'
import type { Habit } from '@/lib/habits/types'
import { stepFor, targetOn } from '@/lib/habits/words'

const BUTTON =
  'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-border bg-background text-foreground transition-colors hover:border-primary disabled:opacity-40 disabled:hover:border-border'

/** Minus, how far along it is, and plus. For habits that are counted. */
export function AmountStepper({ habit, day }: { habit: Habit; day: Day }) {
  const { tick } = useHabits()
  const amount = habit.amounts.get(day) ?? 0
  const target = targetOn(habit, day)
  const step = stepFor(target)
  return (
    <div className="flex items-center gap-3">
      <button type="button" className={BUTTON} disabled={!amount} onClick={() => tick(habit, day, Math.max(0, amount - step))} aria-label={`${step} less, ${habit.name}`}>
        <Minus className="h-4 w-4" aria-hidden />
      </button>
      <div className="min-w-0 flex-1">
        <p className="truncate text-xs text-foreground-muted" aria-live="polite">
          <span className="font-semibold text-foreground">{amount.toLocaleString('en-US')}</span> of {target.toLocaleString('en-US')} {habit.unit}
        </p>
        <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-border">
          <div
            className={`h-full rounded-full transition-all duration-300 ${isDone(habit, day) ? 'bg-accent-success' : 'bg-primary'}`}
            style={{ width: `${Math.min(100, (amount / target) * 100)}%` }}
          />
        </div>
      </div>
      <button type="button" className={BUTTON} onClick={() => tick(habit, day, Math.min(1_000_000, amount + step))} aria-label={`${step} more, ${habit.name}`}>
        <Plus className="h-4 w-4" aria-hidden />
      </button>
    </div>
  )
}
