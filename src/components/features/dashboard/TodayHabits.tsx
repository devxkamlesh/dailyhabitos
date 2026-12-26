'use client'

import { Check, Flame, Moon, PenLine, Timer } from 'lucide-react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useState } from 'react'
import { AmountStepper } from '@/components/features/habits/AmountStepper'
import { DayDialog } from '@/components/features/habits/DayDialog'
import { DayRing } from '@/components/features/habits/DayRing'
import { HabitIcon } from '@/components/features/habits/HabitIcon'
import { TickButton } from '@/components/features/habits/TickButton'
import { useHabits } from '@/components/providers/HabitsProvider'
import { inMinutes } from '@/lib/focus/types'
import { addDays, dayToNumber, type Day } from '@/lib/habits/day'
import { dayResult, isDone, streaks } from '@/lib/habits/rules'
import type { Habit } from '@/lib/habits/types'
import { dayName, firstDayOfAll, isActiveOn, longDay } from '@/lib/habits/words'
import { WeekStrip } from './WeekStrip'

/** What is due today, with one tap for each. The week above it leads to days that still need a tick. */
export function TodayHabits() {
  const { habits, today } = useHabits()
  // How many days back, not which day, so that it moves along at midnight.
  const [wanted, setBack] = useState(0)
  const [noteFor, setNoteFor] = useState<string | null>(null)

  const furthest = dayToNumber(today) - dayToNumber(firstDayOfAll(habits, today))
  const back = Math.min(wanted, furthest)
  const day = addDays(today, -back)
  const due = habits.filter((habit) => dayResult(habit, day) !== 'rest')
  const resting = habits.filter((habit) => dayResult(habit, day) === 'rest' && isActiveOn(habit, day))
  const done = due.filter((habit) => isDone(habit, day)).length
  const noteHabit = habits.find((habit) => habit.id === noteFor)

  return (
    // The rows look at the width of this card, not of the window: the sidebar can be open or closed.
    <section className="@container rounded-2xl border border-border bg-card p-4 sm:p-5" aria-labelledby="today-title">
      <div className="mb-4 flex flex-col gap-4 @3xl:flex-row @3xl:items-center @3xl:justify-between">
        <div className="flex min-w-0 items-center gap-3.5">
          <DayRing done={done} due={due.length} size={56} width={5}>
            {due.length > 0 && done === due.length
              ? <Check className="h-6 w-6 text-accent-success" strokeWidth={3} aria-hidden />
              : <span className="text-sm font-bold tabular-nums text-foreground" aria-hidden>{due.length ? `${Math.round((done / due.length) * 100)}%` : '–'}</span>}
          </DayRing>
          <div className="min-w-0 flex-1" aria-live="polite">
            <h2 id="today-title" className="truncate text-lg font-bold text-foreground">{dayName(day, today)}</h2>
            <p className="truncate text-sm text-foreground-muted">{due.length ? `${done} of ${due.length} done` : 'Nothing due'}</p>
          </div>
          {back > 0 && (
            <button type="button" onClick={() => setBack(0)} className="rounded-xl bg-primary/10 px-3.5 py-2.5 text-sm font-medium text-primary transition-colors hover:bg-primary/20">Today</button>
          )}
        </div>
        <div className="-mx-2 @3xl:mx-0 @3xl:w-[26rem]"><WeekStrip back={back} furthest={furthest} onChange={setBack} /></div>
      </div>

      {due.length > 0 ? (
        <ul className="grid grid-cols-1 gap-2 @5xl:grid-cols-2 @5xl:gap-3">
          {due.map((habit) => <Row key={habit.id} habit={habit} day={day} today={today} onNote={() => setNoteFor(habit.id)} />)}
        </ul>
      ) : (
        <p className="rounded-xl bg-foreground/[0.04] px-4 py-8 text-center text-sm text-foreground-muted">
          {resting.length ? 'A rest day. Your streak is safe.' : <>Nothing is due on {longDay(day)}. <Link href="/habits" className="text-primary underline underline-offset-4">See your habits</Link></>}
        </p>
      )}
      {resting.length > 0 && (
        <p className="mt-3 flex items-start gap-2 text-sm text-foreground-muted">
          <Moon className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
          <span className="min-w-0 [overflow-wrap:anywhere]">Resting: {resting.map((habit) => habit.name).join(', ')}</span>
        </p>
      )}
      {noteHabit && <DayDialog habit={noteHabit} day={day} onClose={() => setNoteFor(null)} />}
    </section>
  )
}

const SMALL = 'relative z-10 flex h-11 w-9 shrink-0 items-center justify-center rounded-lg text-foreground-muted transition-colors hover:text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-primary'

function Row({ habit, day, today, onNote }: { habit: Habit; day: Day; today: Day; onNote: () => void }) {
  const done = isDone(habit, day)
  const { current } = streaks([habit], today)
  // The timer needs internet.
  const canTime = usePathname() !== '/offline' && inMinutes(habit) && day === today && !done
  return (
    <li className={`relative flex flex-wrap items-center gap-x-3 gap-y-3 rounded-2xl border p-3 transition-colors ${done ? 'border-accent-success/30 bg-accent-success/10' : 'border-border-hover bg-foreground/[0.03] hover:border-primary/40'}`}>
      <HabitIcon icon={habit.icon} color={habit.color} />
      <div className="min-w-0 flex-1">
        <h3 className={`truncate text-[15px] font-medium ${done ? 'text-foreground-muted' : 'text-foreground'}`} title={habit.name}>{habit.name}</h3>
        <p className="flex items-center gap-2 text-xs text-foreground-muted">
          {habit.group && <span className="truncate">{habit.group}</span>}
          {current > 0 && (
            <span className="flex shrink-0 items-center gap-0.5"><Flame className="h-3.5 w-3.5 text-accent-warning" aria-hidden /> {current} <span className="sr-only">in a row</span></span>
          )}
        </p>
      </div>
      {/* Below the name when the row is narrow, beside it when there is room. */}
      {habit.kind === 'number' && <div className="order-last basis-full @xl:order-none @xl:basis-52"><AmountStepper habit={habit} day={day} /></div>}
      <div className="flex items-center gap-1">
        {canTime && <Link href={`/focus?habit=${habit.id}`} aria-label={`Focus timer for ${habit.name}`} className={SMALL}><Timer className="h-4 w-4" aria-hidden /></Link>}
        <button type="button" onClick={onNote} aria-label={`Note for ${habit.name}`} className={SMALL}><PenLine className="h-4 w-4" aria-hidden /></button>
        <TickButton habit={habit} day={day} wholeRow={habit.kind === 'yes_no'} />
      </div>
    </li>
  )
}
