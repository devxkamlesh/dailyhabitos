'use client'

import { ArrowUpDown, CheckCircle2, Flame, Plus, Target } from 'lucide-react'
import Link from 'next/link'
import { useState } from 'react'
import { MAIN_BUTTON, PLAIN_BUTTON } from '@/components/features/settings/SettingBlock'
import { useHabits } from '@/components/providers/HabitsProvider'
import { dayCount } from '@/lib/habits/rules'
import { isPaused } from '@/lib/habits/words'
import { HabitCard } from './HabitCard'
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
        <h1 className="text-2xl font-semibold text-foreground">No habits yet</h1>
        <p className="mb-8 mt-2 text-foreground-muted">Pick from a few common ones, or type your own.</p>
        <div className="flex w-full flex-col gap-3 sm:flex-row">
          <Link href="/dashboard" className={`${MAIN_BUTTON} flex-1`}>Pick a few</Link>
          <Link href="/habits/new" className={`${PLAIN_BUTTON} flex-1`}>Type my own</Link>
        </div>
      </div>
    )
  }

  const facts = [
    { icon: Target, tone: 'bg-primary/10 text-primary', value: active.length, label: 'Active' },
    { icon: CheckCircle2, tone: 'bg-accent-success/10 text-accent-success', value: `${done}/${due}`, label: 'Done today' },
    { icon: Flame, tone: 'bg-accent-warning/10 text-accent-warning', value: streak.current, label: 'Day streak' },
  ]

  return (
    <div className="space-y-6 pb-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold text-foreground">My habits</h1>
        <div className="flex gap-2">
          {active.length > 1 && (
            <button type="button" onClick={() => setMoving(!moving)} aria-pressed={moving} className={PLAIN_BUTTON}>
              <ArrowUpDown className="h-4 w-4" aria-hidden /> {moving ? 'Done' : 'Reorder'}
            </button>
          )}
          <Link href="/habits/new" className={MAIN_BUTTON}><Plus className="h-4 w-4" aria-hidden /> New</Link>
        </div>
      </div>

      <ul className="grid grid-cols-3 gap-2 sm:gap-3">
        {facts.map(({ icon: Icon, tone, value, label }) => (
          <li key={label} className="flex flex-col gap-2 rounded-2xl border border-border bg-card p-3 sm:flex-row sm:items-center sm:gap-3 sm:p-4">
            <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${tone}`}><Icon size={18} aria-hidden /></span>
            <p className="min-w-0 text-xs text-foreground-muted">
              <span className="block text-xl font-semibold leading-tight text-foreground">{value}</span> {label}
            </p>
          </li>
        ))}
      </ul>

      {moving ? (
        <ReorderList habits={active} />
      ) : (
        <>
          {groups.length > 1 && (
            <div className="flex flex-wrap gap-2" role="group" aria-label="Show one group">
              {[null, ...groups].map((name) => (
                <button
                  key={name ?? 'all'} type="button" onClick={() => setGroup(name)} aria-pressed={chosen === name}
                  className={`rounded-xl border px-4 py-2.5 text-sm font-medium transition-colors ${chosen === name ? 'border-primary bg-primary text-white' : 'border-border bg-card text-foreground-muted hover:text-foreground'}`}
                >
                  {name ?? 'All'}
                </button>
              ))}
            </div>
          )}
          <h2 className="sr-only">Active habits</h2>
          <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {active.filter((h) => !chosen || h.group === chosen).map((habit) => <HabitCard key={habit.id} habit={habit} />)}
          </ul>
        </>
      )}

      {paused.length > 0 && !moving && (
        <section className="space-y-3">
          <div>
            <h2 className="text-base font-semibold text-foreground">Paused</h2>
            <p className="text-sm text-foreground-muted">These rest until you start them again. Their streaks wait for you.</p>
          </div>
          <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">{paused.map((habit) => <HabitCard key={habit.id} habit={habit} />)}</ul>
        </section>
      )}
    </div>
  )
}
