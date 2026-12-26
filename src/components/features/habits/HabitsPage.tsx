'use client'

import { ArrowUpDown, CheckCircle2, Flame, Plus, Target, TrendingUp } from 'lucide-react'
import Link from 'next/link'
import { useState } from 'react'
import { MAIN_BUTTON, PLAIN_BUTTON } from '@/components/features/settings/SettingBlock'
import { useHabits } from '@/components/providers/HabitsProvider'
import { Fact, FACTS } from '@/components/shared/Fact'
import { consistency, dayCount } from '@/lib/habits/rules'
import { isPaused } from '@/lib/habits/words'
import { DayNames, HabitRow, PausedRow } from './HabitRow'
import { ReorderList } from './ReorderList'

export function HabitsPage() {
  const { habits, today, streak } = useHabits()
  const [group, setGroup] = useState<string | null>(null)
  const [moving, setMoving] = useState(false)

  const active = habits.filter((h) => !isPaused(h))
  const paused = habits.filter(isPaused)
  const groups = [...new Set(active.flatMap((h) => h.group ?? []))]
  // The chosen group may have lost its last habit.
  const chosen = group && groups.includes(group) ? group : null
  const { done, due } = dayCount(habits, today)

  if (!habits.length) {
    return (
      <div className="mx-auto flex max-w-md flex-col items-center py-16 text-center">
        <span className="mb-6 flex h-20 w-20 items-center justify-center rounded-3xl bg-primary/10 text-primary"><Target size={40} aria-hidden /></span>
        <h1 className="text-2xl font-bold text-foreground">No habits yet</h1>
        <p className="mb-8 mt-2 text-foreground-muted">Pick from a few common ones, or type your own.</p>
        <div className="flex w-full flex-col gap-3 sm:flex-row">
          <Link href="/dashboard" className={`${MAIN_BUTTON} flex-1`}>Pick a few</Link>
          <Link href="/habits/new" className={`${PLAIN_BUTTON} flex-1`}>Type my own</Link>
        </div>
      </div>
    )
  }

  const shown = active.filter((h) => !chosen || h.group === chosen)
  const numbers = shown.some((h) => h.kind === 'number')
  const score = consistency(habits, today).percent

  return (
    <div className="mx-auto max-w-6xl space-y-6 pb-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-foreground">My habits</h1>
        <p className="order-last w-full text-sm text-foreground-muted">Forgot a day? Tap it in the list.</p>
        <div className="flex gap-2">
          {active.length > 1 && (
            <button type="button" onClick={() => setMoving(!moving)} aria-pressed={moving} className={PLAIN_BUTTON}>
              <ArrowUpDown className="h-4 w-4" aria-hidden /> {moving ? 'Done' : 'Reorder'}
            </button>
          )}
          <Link href="/habits/new" className={MAIN_BUTTON}><Plus className="h-4 w-4" aria-hidden /> New</Link>
        </div>
      </div>

      <ul className={`${FACTS} overflow-hidden rounded-2xl border border-border`}>
        <Fact icon={CheckCircle2} color="text-accent-success" label="Today" value={due ? `${done} of ${due}` : 'Rest'} unit={due ? 'done' : 'day'} />
        <Fact icon={Flame} color="text-accent-warning" label="Streak" value={streak.current} unit={streak.current === 1 ? 'day' : 'days'} />
        <Fact icon={TrendingUp} color="text-primary" label="Last 30 days" value={score === null ? '–' : `${score}%`} unit="done" />
        <Fact icon={Target} color="text-accent-purple" label="Habits" value={active.length} unit={paused.length ? `and ${paused.length} paused` : 'active'} />
      </ul>

      {moving ? (
        <ReorderList habits={active} />
      ) : active.length > 0 && (
        <section aria-labelledby="active-habits" className="space-y-4">
          <h2 id="active-habits" className="sr-only">Active habits</h2>
          {groups.length > 1 && (
            <div className="flex flex-wrap gap-2" role="group" aria-label="Show one group">
              {[null, ...groups].map((name) => (
                <button
                  key={name ?? 'all'} type="button" onClick={() => setGroup(name)} aria-pressed={chosen === name}
                  className={`flex min-h-11 items-center gap-2 rounded-full border px-4 text-sm font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-primary ${chosen === name ? 'border-primary bg-primary/10 text-primary' : 'border-border bg-card text-foreground-muted hover:text-foreground'}`}
                >
                  {name ?? 'All'} <span className="tabular-nums">{name ? active.filter((h) => h.group === name).length : active.length}</span>
                </button>
              ))}
            </div>
          )}
          <div className="@container rounded-2xl border border-border bg-card">
            <DayNames numbers={numbers} />
            <ul>{shown.map((habit) => <HabitRow key={habit.id} habit={habit} numbers={numbers} />)}</ul>
          </div>
        </section>
      )}

      {paused.length > 0 && !moving && (
        <section className="space-y-3">
          <div>
            <h2 className="font-semibold text-foreground">Paused</h2>
            <p className="text-sm text-foreground-muted">These rest until you start them again. Their streaks wait for you.</p>
          </div>
          <ul className="rounded-2xl border border-border bg-card">{paused.map((habit) => <PausedRow key={habit.id} habit={habit} />)}</ul>
        </section>
      )}
    </div>
  )
}
