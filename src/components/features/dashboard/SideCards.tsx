'use client'

import { Flame } from 'lucide-react'
import Link from 'next/link'
import { useMemo } from 'react'
import { NextBadge } from '@/components/features/habits/NextBadge'
import { useHabits } from '@/components/providers/HabitsProvider'
import { addDays } from '@/lib/habits/day'
import { consistency, CONSISTENCY_DAYS, dayCount } from '@/lib/habits/rules'
import { firstDayOfAll, plural, shortDay } from '@/lib/habits/words'

const CARD = 'min-w-0 rounded-2xl border border-border bg-card p-5'

/** The streak of full days, and what today would do to it. */
export function StreakCard() {
  const { habits, today, streak: { current, longest } } = useHabits()
  const { done, due } = dayCount(habits, today)
  const open = done < due
  return (
    <section aria-labelledby="streak-title" className={`${CARD} flex flex-col justify-between gap-5`}>
      <div>
        <h2 id="streak-title" className="text-sm font-medium text-foreground-muted">Streak</h2>
        <div className="mt-2 flex items-center gap-3">
          <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full ${current ? 'bg-accent-warning/15 text-accent-warning' : 'bg-foreground/[0.06] text-foreground-muted'}`}><Flame size={24} aria-hidden /></span>
          <p className="text-sm text-foreground-muted"><span className="mr-1 text-3xl font-bold tabular-nums text-foreground">{current}</span> {current === 1 ? 'day' : 'days'} in a row</p>
        </div>
        <p className="mt-3 text-sm text-foreground-muted">
          {open ? (current ? `Finish today to make it ${current + 1}.` : 'Finish today to start a new one.') : due ? 'Today is in.' : 'A rest day. Your streak is safe.'}
          {longest > current ? ` Your longest: ${plural(longest, 'day')}.` : current > 1 ? ' Your longest so far.' : ''}
        </p>
      </div>
      <NextBadge />
    </section>
  )
}

/** The score of the last 30 days, with a bar for each day. All the rest is on the Insights page. */
export function ScoreCard() {
  const { habits, today } = useHabits()
  const { percent, days, full } = useMemo(() => {
    const first = firstDayOfAll(habits, today)
    const days = Array.from({ length: CONSISTENCY_DAYS }, (_, i) => addDays(today, i + 1 - CONSISTENCY_DAYS)).map((day) => ({ day, began: day >= first, ...dayCount(habits, day) }))
    return { percent: consistency(habits, today).percent, days, full: days.filter((d) => d.due > 0 && d.done === d.due).length }
  }, [habits, today])

  return (
    <section aria-labelledby="score-title" className={`${CARD} flex flex-1 flex-col`}>
      <div className="flex items-baseline justify-between gap-3">
        <h2 id="score-title" className="text-sm font-medium text-foreground-muted">Last {CONSISTENCY_DAYS} days</h2>
        <Link href="/analytics" className="-my-2 rounded-lg py-2 text-sm font-medium text-primary hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-primary">Insights</Link>
      </div>
      <p className="mt-2 text-sm text-foreground-muted">
        {percent === null ? 'Your score shows here after today.' : <><span className="mr-1 text-3xl font-bold tabular-nums text-foreground">{percent}%</span> done</>}
      </p>

      {/* The bars take the room that is left, so that both columns end on one line. */}
      <div aria-hidden className="mt-4 flex max-h-56 min-h-20 flex-1 items-stretch border-b border-border-hover">
        {days.map(({ day, began, done, due }) => (
          <span key={day} title={!began ? undefined : `${shortDay(day)}: ${due ? `${done} of ${due}` : 'rest day'}`} className="flex min-w-0 flex-1 items-end px-px hover:bg-foreground/[0.06]">
            {began && due > 0 && (
              <i className={`block w-full rounded-t-sm transition-[height] duration-500 ${done === due ? 'bg-accent-success' : done ? 'bg-primary' : 'bg-foreground/20'}`} style={{ height: done ? `${(done / due) * 100}%` : '3px' }} />
            )}
          </span>
        ))}
      </div>
      <p aria-hidden className="mt-1.5 flex justify-between text-xs text-foreground-muted"><span>{shortDay(days[0].day).split(', ')[1]}</span><span>Today</span></p>
      <p className="mt-3 flex items-center gap-2 text-sm text-foreground-muted">
        <span className="h-2.5 w-2.5 shrink-0 rounded-sm bg-accent-success" aria-hidden /> {plural(full, 'day')} with everything done
      </p>
    </section>
  )
}
