'use client'

import { CalendarDays, Check, CheckCircle, Flame, Star, TrendingUp } from 'lucide-react'
import Link from 'next/link'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useHabits } from '@/components/providers/HabitsProvider'
import type { Day } from '@/lib/habits/day'
import { dayCount, dayResult, isDone } from '@/lib/habits/rules'
import type { Habit } from '@/lib/habits/types'
import { daysOf, firstDayOf, firstDayOfAll, isActiveOn, monthOf, plural, shortDay, targetOn } from '@/lib/habits/words'
import { DayDialog } from './DayDialog'
import { HabitIcon } from './HabitIcon'
import { MonthNav } from './MonthNav'

const NAME = 'sticky left-0 z-10 flex w-[7.5rem] shrink-0 items-center gap-2 self-stretch bg-card pr-2 sm:w-40'
const CELL = 'flex min-w-[2.125rem] flex-1 justify-center lg:min-w-[1.6rem]'

/** One row for each habit and one square for each day. Any day that has begun can be changed. */
export function MonthTracker() {
  const { habits, today } = useHabits()
  const [month, setMonth] = useState(() => monthOf(today))
  const [open, setOpen] = useState<{ id: string; day: Day } | null>(null)
  const scroller = useRef<HTMLDivElement>(null)
  const todayCell = useRef<HTMLDivElement>(null)

  const days = useMemo(() => daysOf(month), [month])
  const past = useMemo(() => days.filter((day) => day <= today), [days, today])
  // Habits that were paused for the whole month, or started later, stay out of the way.
  const shown = useMemo(
    () => habits.filter((habit) => days.some((day) => isActiveOn(habit, day) || habit.amounts.has(day))),
    [habits, days]
  )
  const counts = useMemo(() => past.map((day) => ({ day, ...dayCount(shown, day) })), [shown, past])

  // On a phone the month is wider than the screen, so bring today into view.
  useEffect(() => {
    const [box, cell] = [scroller.current, todayCell.current]
    if (box) box.scrollLeft = cell ? cell.offsetLeft - box.clientWidth + cell.clientWidth * 3 : 0
  }, [month])

  // Today is not a miss until it is over.
  const settled = counts.map((c) => (c.day === today ? { ...c, due: c.done } : c))
  const done = settled.reduce((sum, c) => sum + c.done, 0)
  const due = settled.reduce((sum, c) => sum + c.due, 0)
  const percent = due ? Math.round((done / due) * 100) : 0
  const full = counts.filter((c) => c.due > 0 && c.done === c.due).length
  const best = Math.max(0, ...counts.map((c) => (c.due ? Math.round((c.done / c.due) * 100) : 0)))
  const openHabit = open && habits.find((habit) => habit.id === open.id)

  return (
    <section id="month" className="scroll-mt-4 space-y-5 rounded-2xl border border-border bg-card p-4 sm:p-5" aria-labelledby="month-title">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-3">
          <span className="rounded-xl bg-primary/10 p-2"><CalendarDays size={18} className="text-primary" aria-hidden /></span>
          <div>
            <h2 id="month-title" className="text-base font-semibold text-foreground">Month</h2>
            <p className="text-xs text-foreground-muted">Tap any day to change it</p>
          </div>
        </div>
        <MonthNav month={month} first={monthOf(firstDayOfAll(habits, today))} last={monthOf(today)} onChange={setMonth} />
      </div>

      <dl className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Fact icon={TrendingUp} tone="bg-primary/10 text-primary" label="done this month" value={`${percent}%`} />
        <Fact icon={CheckCircle} tone="bg-accent-success/10 text-accent-success" label={done === 1 ? 'tick' : 'ticks'} value={done} />
        <Fact icon={Flame} tone="bg-accent-warning/10 text-accent-warning" label={full === 1 ? 'full day' : 'full days'} value={full} />
        <Fact icon={Star} tone="bg-accent-purple/10 text-accent-purple" label="best day" value={`${best}%`} />
      </dl>

      {shown.length === 0 ? (
        <p className="py-8 text-center text-sm text-foreground-muted">Nothing was due in this month.</p>
      ) : (
        <div ref={scroller} className="scrollbar-slim relative overflow-x-auto pb-2">
          <div className="min-w-max space-y-1">
            <div className="flex">
              <span className={NAME} />
              {days.map((day) => (
                <div key={day} ref={day === today ? todayCell : undefined} className={`${CELL} text-xs ${day === today ? 'font-bold text-primary' : 'text-foreground-muted'}`}>
                  {Number(day.slice(8))}
                </div>
              ))}
              <span className="w-14 shrink-0" />
            </div>
            {shown.map((habit) => (
              <Row key={habit.id} habit={habit} days={days} today={today} onOpen={(day) => setOpen({ id: habit.id, day })} />
            ))}
            <div className="flex items-end pt-3">
              <span className={`${NAME} text-xs text-foreground-muted`}>Each day</span>
              {days.map((day, i) => {
                const count = counts[i]
                const height = count?.due ? Math.round((count.done / count.due) * 100) : 0
                return (
                  <div key={day} className={CELL} title={count?.due ? `${shortDay(day)}: ${count.done} of ${count.due}` : undefined}>
                    <div className="flex h-14 w-5 items-end overflow-hidden rounded-md bg-surface">
                      <div
                        className={`w-full rounded-md transition-all duration-300 ${height === 100 ? 'bg-accent-success' : 'bg-primary/60'}`}
                        style={{ height: `${height}%` }}
                      />
                    </div>
                  </div>
                )
              })}
              <span className="w-14 shrink-0" />
            </div>
          </div>
        </div>
      )}

      <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-foreground-muted">
        <span className="flex items-center gap-1.5"><span className="h-3 w-3 rounded bg-accent-success" /> Done</span>
        <span className="flex items-center gap-1.5"><span className="h-3 w-3 rounded border border-foreground-muted/50" /> Not done</span>
        <span className="flex items-center gap-1.5"><span className="h-1.5 w-1.5 rounded-full bg-foreground-muted/50" /> Rest day</span>
      </p>
      {open && openHabit && <DayDialog habit={openHabit} day={open.day} onClose={() => setOpen(null)} />}
    </section>
  )
}

function Row({ habit, days, today, onOpen }: { habit: Habit; days: Day[]; today: Day; onOpen: (day: Day) => void }) {
  const { toggle } = useHabits()
  const results = days.map((day) => (day <= today ? dayResult(habit, day) : 'rest'))
  const kept = results.filter((r) => r === 'kept').length
  const due = results.filter((r) => r !== 'rest').length
  return (
    <div className="flex items-center">
      <Link href={`/habits/${habit.id}`} className={`${NAME} group`}>
        <HabitIcon icon={habit.icon} color={habit.color} size="sm" />
        <span className="truncate text-xs font-medium text-foreground group-hover:text-primary">{habit.name}</span>
      </Link>
      {days.map((day, i) => {
        const began = day <= today && day >= firstDayOf(habit)
        if (!began) return <div key={day} className={CELL}><span className="h-7 w-7 rounded-lg bg-surface/60 lg:h-6 lg:w-6" /></div>
        const done = isDone(habit, day)
        const amount = habit.amounts.get(day) ?? 0
        const state = done ? 'done' : amount ? `${amount} of ${targetOn(habit, day)}` : results[i] === 'rest' ? 'rest day' : 'not done'
        return (
          <div key={day} className={`${CELL} py-0.5 ${day === today ? 'rounded-lg bg-primary/10' : ''}`}>
            <button
              type="button"
              onClick={() => (habit.kind === 'number' ? onOpen(day) : toggle(habit, day))}
              aria-label={`${habit.name}, ${shortDay(day)}: ${state}`}
              aria-pressed={habit.kind === 'yes_no' ? done : undefined}
              className={`relative flex h-7 w-7 lg:h-6 lg:w-6 items-center justify-center overflow-hidden rounded-lg border transition-all hover:scale-110 active:scale-90 ${
                done ? 'border-accent-success bg-accent-success text-white'
                : results[i] === 'rest' ? 'border-transparent hover:border-primary'
                : day === today ? 'border-2 border-primary' : 'border-foreground-muted/40 hover:border-primary'
              }`}
            >
              {done ? <Check className="h-4 w-4" strokeWidth={3} aria-hidden />
                : amount ? <span className="absolute inset-x-0 bottom-0 bg-primary/50" style={{ height: `${Math.max(12, (amount / targetOn(habit, day)) * 100)}%` }} />
                : results[i] === 'rest' && <span className="h-1.5 w-1.5 rounded-full bg-foreground-muted/50" />}
            </button>
          </div>
        )
      })}
      <span className="w-14 shrink-0 pl-2 text-right text-xs tabular-nums text-foreground-muted" title={`${plural(kept, 'day')} done, out of ${due}`}>{kept}/{due}</span>
    </div>
  )
}

function Fact({ icon: Icon, tone, label, value }: { icon: typeof Star; tone: string; label: string; value: number | string }) {
  return (
    <div className="flex items-center gap-2.5 rounded-2xl border border-border p-3">
      <span className={`rounded-lg p-1.5 ${tone}`}><Icon size={16} aria-hidden /></span>
      <div className="flex min-w-0 flex-col-reverse">
        <dt className="text-xs text-foreground-muted">{label}</dt>
        <dd className="text-lg font-bold leading-tight text-foreground">{value}</dd>
      </div>
    </div>
  )
}
