'use client'

import { ChevronLeft, ChevronRight, Flame, PenLine, Target, Timer } from 'lucide-react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useState } from 'react'
import { AmountStepper } from '@/components/features/habits/AmountStepper'
import { DayDialog } from '@/components/features/habits/DayDialog'
import { HabitIcon } from '@/components/features/habits/HabitIcon'
import { TickButton } from '@/components/features/habits/TickButton'
import { useHabits } from '@/components/providers/HabitsProvider'
import { inMinutes } from '@/lib/focus/types'
import { addDays, dayToNumber, type Day } from '@/lib/habits/day'
import { dayResult, isDone, streaks } from '@/lib/habits/rules'
import type { Habit } from '@/lib/habits/types'
import { dayName, firstDayOfAll, isActiveOn, longDay } from '@/lib/habits/words'

const ARROW = 'flex h-10 w-10 items-center justify-center rounded-xl text-foreground-muted transition-colors hover:bg-surface hover:text-foreground disabled:opacity-30'

/** What is due today, with one tap for each. The arrow goes back to days that still need a tick. */
export function TodayHabits() {
  const { habits, today } = useHabits()
  // How many days back, not which day, so that it moves along at midnight.
  const [back, setBack] = useState(0)
  const [noteFor, setNoteFor] = useState<string | null>(null)

  const furthest = dayToNumber(today) - dayToNumber(firstDayOfAll(habits, today))
  const day = addDays(today, -Math.min(back, furthest))
  const due = habits.filter((habit) => dayResult(habit, day) !== 'rest')
  const resting = habits.filter((habit) => dayResult(habit, day) === 'rest' && isActiveOn(habit, day))
  const done = due.filter((habit) => isDone(habit, day)).length
  const name = dayName(day, today)
  const noteHabit = habits.find((habit) => habit.id === noteFor)

  return (
    <section className="rounded-2xl border border-border bg-card p-4 sm:p-5" aria-labelledby="today-title">
      <div className="mb-4 flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-3">
          <span className="rounded-xl bg-primary/10 p-2"><Target size={18} className="text-primary" aria-hidden /></span>
          <div className="min-w-0" aria-live="polite">
            <h2 id="today-title" className="truncate text-base font-semibold text-foreground">{name}</h2>
            <p className="truncate text-xs text-foreground-muted">{due.length ? `${done} of ${due.length} done` : 'Nothing due'}</p>
          </div>
        </div>
        <div className="flex shrink-0 items-center">
          {day !== today && (
            <button type="button" onClick={() => setBack(0)} className="rounded-xl px-3 py-2.5 text-sm font-medium text-primary hover:bg-primary/10">Today</button>
          )}
          <button type="button" className={ARROW} disabled={back >= furthest} onClick={() => setBack(back + 1)} aria-label="Day before">
            <ChevronLeft className="h-5 w-5" aria-hidden />
          </button>
          <button type="button" className={ARROW} disabled={day === today} onClick={() => setBack(Math.max(0, back - 1))} aria-label="Day after">
            <ChevronRight className="h-5 w-5" aria-hidden />
          </button>
        </div>
      </div>

      {due.length > 0 ? (
        <ul className="space-y-2">
          {due.map((habit) => <Row key={habit.id} habit={habit} day={day} today={today} onNote={() => setNoteFor(habit.id)} />)}
        </ul>
      ) : (
        <p className="rounded-xl bg-surface px-4 py-6 text-center text-sm text-foreground-muted">
          {resting.length ? 'A rest day. Your streak is safe.' : <>Nothing is due on {longDay(day)}. <Link href="/habits" className="text-primary hover:underline">See your habits</Link></>}
        </p>
      )}
      {resting.length > 0 && (
        <p className="mt-3 text-xs text-foreground-muted">Resting: {resting.map((habit) => habit.name).join(', ')}</p>
      )}
      {noteHabit && <DayDialog habit={noteHabit} day={day} onClose={() => setNoteFor(null)} />}
    </section>
  )
}

function Row({ habit, day, today, onNote }: { habit: Habit; day: Day; today: Day; onNote: () => void }) {
  const done = isDone(habit, day)
  const { current } = streaks([habit], today)
  // The timer needs internet.
  const canTime = usePathname() !== '/offline' && inMinutes(habit) && day === today && !done
  return (
    <li className={`relative rounded-xl border p-3 transition-colors ${done ? 'border-accent-success/30 bg-accent-success/10' : 'border-border bg-surface hover:border-primary/30'}`}>
      <div className="flex items-center gap-3">
        <HabitIcon icon={habit.icon} color={habit.color} />
        <div className="min-w-0 flex-1">
          <h3 className={`truncate text-sm font-medium ${done ? 'text-foreground-muted' : 'text-foreground'}`}>{habit.name}</h3>
          <p className="flex items-center gap-2 truncate text-xs text-foreground-muted">
            {habit.group && <span className="truncate">{habit.group}</span>}
            {current > 0 && (
              <span className="flex shrink-0 items-center gap-0.5"><Flame className="h-3.5 w-3.5 text-accent-warning" aria-hidden /> {current} <span className="sr-only">in a row</span></span>
            )}
          </p>
        </div>
        {canTime && (
          <Link
            href={`/focus?habit=${habit.id}`} aria-label={`Focus timer for ${habit.name}`}
            className="relative z-10 flex h-11 w-9 items-center justify-center rounded-lg text-foreground-muted transition-colors hover:text-foreground"
          >
            <Timer className="h-4 w-4" aria-hidden />
          </Link>
        )}
        <button
          type="button" onClick={onNote} aria-label={`Note for ${habit.name}`}
          className="relative z-10 flex h-11 w-9 items-center justify-center rounded-lg text-foreground-muted transition-colors hover:text-foreground"
        >
          <PenLine className="h-4 w-4" aria-hidden />
        </button>
        <TickButton habit={habit} day={day} wholeRow={habit.kind === 'yes_no'} />
      </div>
      {habit.kind === 'number' && <div className="mt-3"><AmountStepper habit={habit} day={day} /></div>}
    </li>
  )
}
