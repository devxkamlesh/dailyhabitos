'use client'

import { Check, ChevronLeft, ChevronRight } from 'lucide-react'
import { DayRing } from '@/components/features/habits/DayRing'
import { useHabits } from '@/components/providers/HabitsProvider'
import { addDays } from '@/lib/habits/day'
import { dayCount } from '@/lib/habits/rules'
import { shortDay, weekdayName } from '@/lib/habits/words'

const ARROW = 'flex h-11 w-9 shrink-0 items-center justify-center rounded-xl text-foreground-muted transition-colors hover:bg-foreground/5 hover:text-foreground disabled:opacity-30 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary'

/** Seven days side by side, each with how much of it is done. `back` is how many days before today is chosen. */
export function WeekStrip({ back, furthest, onChange }: { back: number; furthest: number; onChange: (back: number) => void }) {
  const { habits, today } = useHabits()
  // The last one is today, or a whole number of weeks before it.
  const newest = Math.floor(back / 7) * 7
  return (
    <div className="flex items-center gap-1">
      <button type="button" className={ARROW} disabled={back >= furthest} onClick={() => onChange(back + 1)} aria-label="Day before">
        <ChevronLeft className="h-5 w-5" aria-hidden />
      </button>
      <div className="grid min-w-0 flex-1 grid-cols-7 gap-0.5 sm:gap-1" role="group" aria-label="Choose a day">
        {Array.from({ length: 7 }, (_, i) => {
          const ago = newest + 6 - i
          const day = addDays(today, -ago)
          const { done, due } = dayCount(habits, day)
          const full = due > 0 && done === due
          const chosen = ago === back
          return (
            <button
              key={day} type="button" disabled={ago > furthest} onClick={() => onChange(ago)} aria-pressed={chosen}
              aria-label={`${shortDay(day)}, ${due ? `${done} of ${due}` : 'nothing due'}`}
              className={`flex flex-col items-center gap-1.5 rounded-xl py-2 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:opacity-35 ${chosen ? 'bg-primary/10' : 'enabled:hover:bg-foreground/5'}`}
            >
              <span className={`text-[11px] font-medium ${chosen ? 'text-primary' : 'text-foreground-muted'}`}>{weekdayName(day)}</span>
              <DayRing done={done} due={due} size={32}>
                {full
                  ? <Check className="h-4 w-4 text-accent-success" strokeWidth={3} aria-hidden />
                  : <span className={`text-xs font-semibold tabular-nums ${chosen ? 'text-primary' : 'text-foreground'}`}>{Number(day.slice(8))}</span>}
              </DayRing>
            </button>
          )
        })}
      </div>
      <button type="button" className={ARROW} disabled={back === 0} onClick={() => onChange(back - 1)} aria-label="Day after">
        <ChevronRight className="h-5 w-5" aria-hidden />
      </button>
    </div>
  )
}
