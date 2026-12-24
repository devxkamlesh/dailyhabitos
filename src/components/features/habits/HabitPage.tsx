'use client'

import { ArrowLeft, Check, CheckCircle2, Flame, TrendingUp, Trophy } from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { useHabits } from '@/components/providers/HabitsProvider'
import { api } from '@/lib/api/client'
import { weekdayOf, type Day } from '@/lib/habits/day'
import { consistency, dayResult, isDone, streaks } from '@/lib/habits/rules'
import type { Habit } from '@/lib/habits/types'
import { daysInWords, daysOf, firstDayOf, isPaused, latestRules, longDay, monthOf, shortDay, targetOn, WEEKDAY_NAMES } from '@/lib/habits/words'
import { DayDialog } from './DayDialog'
import { HabitActions } from './HabitActions'
import { HabitIcon } from './HabitIcon'
import { MonthNav } from './MonthNav'

/** Everything about one habit: its numbers, its calendar and its notes. */
export function HabitPage({ id }: { id: string }) {
  const { habits } = useHabits()
  const habit = habits.find((h) => h.id === id)
  return (
    <div className="space-y-6 pb-8">
      <Link href="/habits" className="inline-flex items-center gap-2 text-sm text-foreground-muted hover:text-foreground">
        <ArrowLeft className="h-4 w-4" aria-hidden /> All habits
      </Link>
      {habit ? <Details habit={habit} /> : <p className="py-16 text-center text-foreground-muted">That habit is not here any more.</p>}
    </div>
  )
}

function Details({ habit }: { habit: Habit }) {
  const { today } = useHabits()
  const router = useRouter()
  const [open, setOpen] = useState<Day | null>(null)
  const [notes, setNotes] = useState<{ day: Day; note: string }[]>([])
  const loadNotes = useCallback(() => api.habits.notes(habit.id).then(({ data }) => data && setNotes(data)), [habit.id])
  useEffect(() => void loadNotes(), [loadNotes])

  const facts = useMemo(() => {
    const { current, longest } = streaks([habit], today)
    const { percent } = consistency([habit], today)
    return [
      { icon: Flame, tone: 'text-accent-warning', label: 'Streak now', value: current },
      { icon: Trophy, tone: 'text-accent-purple', label: 'Longest streak', value: longest },
      { icon: TrendingUp, tone: 'text-primary', label: 'Last 30 days', value: percent === null ? 'None due' : `${percent}%` },
      { icon: CheckCircle2, tone: 'text-accent-success', label: 'Days done', value: [...habit.amounts.keys()].filter((day) => isDone(habit, day)).length },
    ]
  }, [habit, today])

  return (
    <>
      <div className="flex items-start gap-4 rounded-2xl border border-border bg-card p-5">
        <HabitIcon icon={habit.icon} color={habit.color} />
        <div className="min-w-0 flex-1">
          <h1 className="break-words text-xl font-semibold text-foreground">{habit.name}</h1>
          <p className="text-sm text-foreground-muted">
            {[
              isPaused(habit) && 'Paused', habit.group, daysInWords(latestRules(habit).weekdays),
              habit.kind === 'number' && `${latestRules(habit).target.toLocaleString('en-US')} ${habit.unit ?? ''}`,
              habit.reminders.length > 0 && `Reminder at ${habit.reminders.join(', ')}`,
              `since ${shortDay(firstDayOf(habit))}`,
            ].filter(Boolean).join(' · ')}
          </p>
          {habit.note && <p className="mt-3 whitespace-pre-line break-words text-sm text-foreground">{habit.note}</p>}
        </div>
        <HabitActions habit={habit} onDeleted={() => router.push('/habits')} />
      </div>

      <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {facts.map(({ icon: Icon, tone, label, value }) => (
          <div key={label} className="rounded-2xl border border-border bg-card p-4">
            <dt className="flex items-center gap-2 text-xs text-foreground-muted"><Icon className={`h-4 w-4 ${tone}`} aria-hidden /> {label}</dt>
            <dd className="mt-2 text-2xl font-bold text-foreground">{value}</dd>
          </div>
        ))}
      </dl>

      <div className="grid gap-6 lg:grid-cols-2">
        <Calendar habit={habit} today={today} onOpen={setOpen} />
        <section className="rounded-2xl border border-border bg-card p-5">
          <h2 className="text-base font-semibold text-foreground">Notes</h2>
          {notes.length === 0 ? (
            <p className="mt-2 text-sm text-foreground-muted">Tap a day to write one.</p>
          ) : (
            <ul className="mt-3 max-h-96 space-y-3 overflow-y-auto">
              {notes.map(({ day, note }) => (
                <li key={day}>
                  <button type="button" onClick={() => setOpen(day)} className="block w-full rounded-xl border border-border p-3 text-left transition-colors hover:border-primary/40">
                    <span className="text-xs text-foreground-muted">{longDay(day)}</span>
                    <span className="mt-1 block whitespace-pre-line break-words text-sm text-foreground">{note}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
      {open && (
        <DayDialog
          habit={habit} day={open}
          onClose={(noteChanged) => {
            setOpen(null)
            if (noteChanged) void loadNotes()
          }}
        />
      )}
    </>
  )
}

function Calendar({ habit, today, onOpen }: { habit: Habit; today: Day; onOpen: (day: Day) => void }) {
  const [month, setMonth] = useState(() => monthOf(today))
  const days = daysOf(month)
  return (
    <section className="rounded-2xl border border-border bg-card p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-base font-semibold text-foreground">Calendar</h2>
        <MonthNav month={month} first={monthOf(firstDayOf(habit))} last={monthOf(today)} onChange={setMonth} />
      </div>
      <div className="grid grid-cols-7 gap-1.5 text-center">
        {WEEKDAY_NAMES.map((name) => <span key={name} className="pb-1 text-xs text-foreground-muted">{name.slice(0, 3)}</span>)}
        {days.map((day, i) => {
          const start = i === 0 ? { gridColumnStart: weekdayOf(day) + 1 } : undefined
          const number = Number(day.slice(8))
          if (day > today || day < firstDayOf(habit)) return <span key={day} style={start} className="flex h-11 items-center justify-center text-sm text-foreground-muted/50">{number}</span>
          const done = isDone(habit, day)
          const amount = habit.amounts.get(day) ?? 0
          const rest = dayResult(habit, day) === 'rest'
          return (
            <button
              key={day} type="button" style={start} onClick={() => onOpen(day)}
              aria-label={`${shortDay(day)}: ${done ? 'done' : amount ? `${amount} of ${targetOn(habit, day)}` : rest ? 'rest day' : 'not done'}`}
              className={`flex h-11 flex-col items-center justify-center rounded-xl border text-sm transition-colors ${
                done ? 'border-accent-success/40 bg-accent-success/15 text-foreground hover:border-accent-success'
                : `${day === today ? 'border-primary' : rest ? 'border-transparent' : 'border-border'} ${rest ? 'text-foreground-muted' : 'text-foreground'} hover:border-primary`
              }`}
            >
              {number}
              {done ? <Check className="h-3 w-3 text-accent-success" strokeWidth={3} aria-hidden />
                : amount ? <span className="mt-0.5 h-1 w-4 rounded-full bg-primary" />
                : rest && <span className="mt-0.5 h-1 w-1 rounded-full bg-foreground-muted/50" />}
            </button>
          )
        })}
      </div>
    </section>
  )
}
