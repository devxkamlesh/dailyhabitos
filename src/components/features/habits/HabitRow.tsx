'use client'

import { Bell, Check, Flame, Play } from 'lucide-react'
import Link from 'next/link'
import { useMemo, useState, type ReactNode } from 'react'
import { PLAIN_BUTTON } from '@/components/features/settings/SettingBlock'
import { useHabits } from '@/components/providers/HabitsProvider'
import { useDialog } from '@/components/ui/dialog'
import { addDays, type Day } from '@/lib/habits/day'
import { consistency, dayResult, isDone, streaks } from '@/lib/habits/rules'
import type { Habit } from '@/lib/habits/types'
import { daysInWords, firstDayOf, latestRules, plural, shortDay, targetOn, weekdayName } from '@/lib/habits/words'
import { AmountStepper } from './AmountStepper'
import { DayDialog } from './DayDialog'
import { HabitActions } from './HabitActions'
import { HabitIcon } from './HabitIcon'
import { TickButton } from './TickButton'

/** Today and the 6 days before it. */
const lastDays = (today: Day) => Array.from({ length: 7 }, (_, i) => addDays(today, i - 6))

/**
 * Where the parts of a row go. They look at the width of the list, not of the window: below each other on a phone, on
 * two lines on a tablet, and all on one line when there is room. `numbers` keeps a column free for counted habits.
 */
const WIDE = {
  numbers: "@4xl:grid-cols-[minmax(0,1fr)_12rem_18.5rem_7.5rem_2.5rem] @4xl:[grid-template-areas:'name_step_days_facts_menu']",
  plain: "@4xl:grid-cols-[minmax(0,1fr)_18.5rem_7.5rem_2.5rem] @4xl:[grid-template-areas:'name_days_facts_menu']",
}
const LINES = 'grid items-center gap-x-4 gap-y-4 grid-cols-[minmax(0,1fr)_2.5rem] @2xl:grid-cols-[minmax(0,1fr)_18.5rem_2.5rem]'
const NARROW = {
  number: "[grid-template-areas:'name_menu'_'step_step'_'days_days'_'facts_facts'] @2xl:[grid-template-areas:'name_days_menu'_'facts_step_.']",
  yes_no: "[grid-template-areas:'name_menu'_'days_days'_'facts_facts'] @2xl:[grid-template-areas:'name_days_menu'_'facts_facts_.']",
}

/** Today is larger, so it gets more room. */
const DAYS = 'grid grid-cols-[repeat(6,minmax(0,1fr))_3.5rem]'

/** The names of the days, once above the list when every row is one line. */
export function DayNames({ numbers }: { numbers: boolean }) {
  const { today } = useHabits()
  return (
    <div className={`hidden px-4 pb-2 pt-3 text-xs text-foreground-muted @4xl:grid @4xl:gap-x-4 ${WIDE[numbers ? 'numbers' : 'plain']}`} aria-hidden>
      <div className={`${DAYS} text-center [grid-area:days]`}>
        {lastDays(today).map((day) => <span key={day} className={day === today ? 'font-semibold text-primary' : ''}>{day === today ? 'Today' : weekdayName(day)}</span>)}
      </div>
    </div>
  )
}

/** One habit on the Habits page, with its last 7 days. Any of them can be changed. */
export function HabitRow({ habit, numbers }: { habit: Habit; numbers: boolean }) {
  const { today } = useHabits()
  const [open, setOpen] = useState<Day | null>(null)
  const { current, score } = useMemo(() => ({ ...streaks([habit], today), score: consistency([habit], today) }), [habit, today])
  const resting = dayResult(habit, today) === 'rest'

  return (
    <li className={`border-t border-border p-4 first:border-t-0 @4xl:py-3 @4xl:first:border-t ${LINES} ${NARROW[habit.kind]} ${WIDE[numbers ? 'numbers' : 'plain']}`}>
      <Name habit={habit}>
        {[habit.group, daysInWords(latestRules(habit).weekdays)].filter(Boolean).join(' · ')}
        {habit.reminders.length > 0 && (
          <span className="ml-2 inline-flex items-center gap-1 whitespace-nowrap"><Bell className="h-3 w-3" aria-hidden /><span className="sr-only">Reminder at</span> {habit.reminders.join(', ')}</span>
        )}
      </Name>
      <div className="[grid-area:menu]"><HabitActions habit={habit} /></div>
      {habit.kind === 'number' && (
        <div className="[grid-area:step]">
          {resting ? <p className="text-sm text-foreground-muted">Rest day</p> : <AmountStepper habit={habit} day={today} />}
        </div>
      )}
      <div role="group" aria-label={`${habit.name}, last 7 days`} className={`${DAYS} [grid-area:days]`}>
        {lastDays(today).map((day) => (
          <div key={day} className="flex flex-col items-center gap-1.5">
            <span className={`text-xs @4xl:hidden ${day === today ? 'font-semibold text-primary' : 'text-foreground-muted'}`} aria-hidden>{day === today ? 'Today' : weekdayName(day)}</span>
            <span className="flex h-11 items-center">
              {day === today && !resting ? <TickButton habit={habit} day={day} /> : <DayButton habit={habit} day={day} onOpen={() => setOpen(day)} />}
            </span>
          </div>
        ))}
      </div>
      <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-foreground-muted [grid-area:facts] @4xl:flex-col @4xl:items-start @4xl:gap-x-0">
        <span className="flex items-center gap-1.5 whitespace-nowrap">
          <Flame className={`h-4 w-4 ${current ? 'text-accent-warning' : ''}`} aria-hidden />
          {current ? <span><span className="font-semibold tabular-nums text-foreground">{current}</span> in a row</span> : 'No streak yet'}
        </span>
        {score.percent !== null && (
          <span className="whitespace-nowrap" title={`${score.done} of ${score.due} done in the last 30 days`}><span className="font-semibold tabular-nums text-foreground">{score.percent}%</span> in 30 days</span>
        )}
      </p>
      {open && <DayDialog habit={habit} day={open} onClose={() => setOpen(null)} />}
    </li>
  )
}

/** A day that is over. One tap for a yes-or-no habit; a counted one asks how much. */
function DayButton({ habit, day, onOpen }: { habit: Habit; day: Day; onOpen: () => void }) {
  const { toggle } = useHabits()
  if (day < firstDayOf(habit)) return <span className="h-1 w-3 rounded-full bg-foreground/10" title="Before its first day" />

  const done = isDone(habit, day)
  const amount = habit.amounts.get(day) ?? 0
  const target = targetOn(habit, day)
  const rest = dayResult(habit, day) === 'rest'
  const state = done ? 'done' : amount ? `${amount} of ${target}` : rest ? 'rest day' : 'not done'
  return (
    <button
      type="button"
      onClick={() => (habit.kind === 'number' ? onOpen() : toggle(habit, day))}
      aria-label={`${habit.name}, ${shortDay(day)}: ${state}`}
      aria-pressed={habit.kind === 'yes_no' ? done : undefined}
      title={`${shortDay(day)}: ${state}`}
      className={`relative flex h-9 w-9 items-center justify-center overflow-hidden rounded-full border transition-all hover:border-primary active:scale-90 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
        done ? 'border-transparent bg-accent-success/20 text-accent-success' : rest ? 'border-transparent' : 'border-foreground-muted/50'
      }`}
    >
      {done ? <Check className="h-4 w-4" strokeWidth={3} aria-hidden />
        : amount ? <span className="absolute inset-x-0 bottom-0 bg-primary/40" style={{ height: `${Math.max(15, (amount / target) * 100)}%` }} />
        : rest && <span className="h-1.5 w-1.5 rounded-full bg-foreground-muted/60" />}
    </button>
  )
}

/** A habit that rests until it is started again. */
export function PausedRow({ habit }: { habit: Habit }) {
  const { pause } = useHabits()
  const dialog = useDialog()
  const [busy, setBusy] = useState(false)
  const start = async () => {
    setBusy(true)
    const problem = await pause(habit.id, false)
    setBusy(false)
    if (problem) await dialog.error(problem)
  }
  return (
    <li className="flex flex-wrap items-center gap-3 border-t border-border p-4 first:border-t-0">
      <div className="min-w-0 flex-[1_1_12rem]"><Name habit={habit}>{habit.amounts.size ? `${plural(habit.amounts.size, 'tick')} kept` : 'No ticks yet'}</Name></div>
      <button type="button" onClick={start} disabled={busy} aria-label={`Start again, ${habit.name}`} className={PLAIN_BUTTON}><Play className="h-4 w-4" aria-hidden /> Start again</button>
      <HabitActions habit={habit} />
    </li>
  )
}

function Name({ habit, children }: { habit: Habit; children: ReactNode }) {
  return (
    <div className="flex min-w-0 items-center gap-3 [grid-area:name]">
      <HabitIcon icon={habit.icon} color={habit.color} />
      <div className="min-w-0 flex-1">
        <h3 className="line-clamp-2 font-medium leading-snug text-foreground [overflow-wrap:anywhere]">
          <Link href={`/habits/${habit.id}`} className="hover:text-primary">{habit.name}</Link>
        </h3>
        <p className="mt-0.5 text-xs text-foreground-muted [overflow-wrap:anywhere]">{children}</p>
      </div>
    </div>
  )
}
