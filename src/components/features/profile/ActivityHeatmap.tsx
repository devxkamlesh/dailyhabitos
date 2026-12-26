'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { useHabits } from '@/components/providers/HabitsProvider'
import { addDays, weekdayOf, type Day } from '@/lib/habits/day'
import { dayCount } from '@/lib/habits/rules'
import { firstDayOfAll, longDay, plural } from '@/lib/habits/words'

const WEEKS = 53
const LEVELS = ['bg-foreground/[0.07]', 'bg-primary/30', 'bg-primary/50', 'bg-primary/75', 'bg-primary']
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

/** The last 12 months, a square for each day: the more of that day's habits were done, the stronger the colour. */
export function ActivityHeatmap() {
  const { habits, today } = useHabits()
  const [shown, setShown] = useState<Day | null>(null)
  const scroller = useRef<HTMLDivElement>(null)

  const { days, months, active } = useMemo(() => {
    // Weeks start on Monday, and the last one is this week.
    const monday = addDays(today, -weekdayOf(today) - (WEEKS - 1) * 7)
    const begun = firstDayOfAll(habits, today)
    const days = Array.from({ length: (WEEKS - 1) * 7 + weekdayOf(today) + 1 }, (_, i) => {
      const day = addDays(monday, i)
      return { day, begun: habits.length > 0 && day >= begun, ...(day >= begun ? dayCount(habits, day) : { done: 0, due: 0 }) }
    })
    // A month is named above the week that has its first day.
    const months = days.flatMap(({ day }, i) => (day.endsWith('-01') && i < (WEEKS - 2) * 7 ? [{ week: Math.floor(i / 7), name: MONTHS[Number(day.slice(5, 7)) - 1] }] : []))
    return { days, months, active: days.filter((d) => d.done > 0).length }
  }, [habits, today])

  // A phone shows a part of it. That part should be now, not a year ago.
  useEffect(() => {
    if (scroller.current) scroller.current.scrollLeft = scroller.current.scrollWidth
  }, [])

  const chosen = days.find((d) => d.day === shown)
  const inWords = (d: (typeof days)[number]) => (!d.begun ? 'before your first habit' : d.due ? `${d.done} of ${d.due} done` : 'rest day')
  const columns = { gridTemplateColumns: `repeat(${WEEKS}, minmax(0, 1fr))` }

  return (
    <section aria-label="Activity" className="rounded-2xl border border-border bg-card p-5 sm:p-6">
      <h2 className="font-semibold text-foreground">Activity</h2>
      <p className="text-sm text-foreground-muted">{active ? `You did something on ${plural(active, 'day')} in the last 12 months.` : 'Your first tick lights up the first square.'}</p>

      <div
        ref={scroller} role="region" aria-label="Your days in the last 12 months" tabIndex={0}
        className="mt-5 overflow-x-auto rounded-lg pb-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
      >
        <div className="flex min-w-[54rem] gap-2 pr-1 text-xs text-foreground-muted" aria-hidden>
          <div className="grid shrink-0 grid-rows-7 gap-1 pt-6">
            {['Mon', '', 'Wed', '', 'Fri', '', 'Sun'].map((name, i) => <span key={i} className="flex items-center text-[11px] leading-none">{name}</span>)}
          </div>
          <div className="min-w-0 flex-1">
            <div className="grid h-6 gap-1" style={columns}>
              {months.map(({ week, name }) => <span key={`${name}${week}`} className="whitespace-nowrap" style={{ gridColumnStart: week + 1, gridRow: 1 }}>{name}</span>)}
            </div>
            <div
              className="grid grid-flow-col grid-rows-7 gap-1" style={columns}
              onPointerOver={(event) => setShown((event.target as HTMLElement).dataset.day ?? null)}
              onPointerLeave={() => setShown(null)}
            >
              {days.map((d) => (
                <span
                  key={d.day} data-day={d.day}
                  className={`aspect-square rounded-[4px] hover:ring-2 hover:ring-foreground/60 ${d.begun ? LEVELS[d.due ? Math.ceil((d.done / d.due) * 4) : 0] : 'border border-foreground/10'} ${d.day === today ? 'ring-2 ring-primary/60' : ''}`}
                />
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-x-6 gap-y-2 text-sm text-foreground-muted">
        <p>{chosen ? <><span className="font-medium text-foreground">{longDay(chosen.day)}</span>: {inWords(chosen)}</> : 'Point at a day, or tap it, to see it.'}</p>
        <p className="flex items-center gap-1.5 text-xs" aria-hidden>Nothing {LEVELS.map((level) => <i key={level} className={`h-3.5 w-3.5 rounded-[4px] ${level}`} />)} Everything</p>
      </div>
    </section>
  )
}
