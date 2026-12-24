'use client'

import { Flame } from 'lucide-react'
import Link from 'next/link'
import { useMemo } from 'react'
import { useHabits } from '@/components/providers/HabitsProvider'
import { dayResult, isDone, streaks } from '@/lib/habits/rules'
import type { Habit } from '@/lib/habits/types'
import { daysInWords, isPaused, latestRules } from '@/lib/habits/words'
import { AmountStepper } from './AmountStepper'
import { HabitActions } from './HabitActions'
import { HabitIcon } from './HabitIcon'
import { TickButton } from './TickButton'

/** One habit on the Habits page. */
export function HabitCard({ habit }: { habit: Habit }) {
  const { today } = useHabits()
  const { current } = useMemo(() => streaks([habit], today), [habit, today])
  const paused = isPaused(habit)
  const resting = dayResult(habit, today) === 'rest'

  return (
    <li className={`flex flex-col gap-4 rounded-2xl border bg-card p-4 transition-colors ${!resting && isDone(habit, today) ? 'border-accent-success/40' : 'border-border'}`}>
      <div className="flex items-start gap-3">
        <HabitIcon icon={habit.icon} color={habit.color} />
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-sm font-medium text-foreground">
            <Link href={`/habits/${habit.id}`} className="hover:text-primary">{habit.name}</Link>
          </h3>
          <p className="truncate text-xs text-foreground-muted">
            {[habit.group, daysInWords(latestRules(habit).weekdays)].filter(Boolean).join(' · ')}
          </p>
        </div>
        <HabitActions habit={habit} />
      </div>
      {habit.kind === 'number' && !resting && <AmountStepper habit={habit} day={today} />}
      <div className="mt-auto flex min-h-11 items-center justify-between gap-3">
        <span className="flex items-center gap-1.5 text-xs text-foreground-muted">
          <Flame className={`h-4 w-4 ${current ? 'text-accent-warning' : ''}`} aria-hidden />
          {current ? `${current} in a row` : 'No streak yet'}
        </span>
        {resting ? <span className="text-xs text-foreground-muted">{paused ? 'Paused' : 'Rest day'}</span> : <TickButton habit={habit} day={today} />}
      </div>
    </li>
  )
}
