'use client'

import Link from 'next/link'
import NumberFlow from '@number-flow/react'
import { Check, Flame, Plus } from 'lucide-react'
import { FOCUS, PRIMARY, SECONDARY } from '@/components/site/ui'
import { useDemo } from './DemoContext'
import { isDue } from './habits'
import { LAST_DAY, dateLabel } from './year'

export function HomeHero() {
  return (
    <section className="overflow-hidden rounded-2xl border border-border bg-gradient-to-br from-blue-500/20 via-cyan-500/10 to-sky-500/5 px-5 py-8 sm:px-8 md:py-12">
      <div className="grid items-center gap-10 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
        <div>
          <h1 className="text-[2.65rem] font-bold leading-[1.02] tracking-tight sm:text-6xl xl:text-7xl">
            Miss a day. <span className="block text-primary">Keep the year.</span>
          </h1>
          <p className="mt-5 max-w-lg text-base leading-relaxed text-foreground/75 md:text-lg">
            Habitos is a free habit tracker that counts every day you show up, so one bad Tuesday stays one bad Tuesday.
            This page is the app with a sample account in it. Go on, tick something.
          </p>
          <div className="mt-7 flex flex-wrap items-center gap-3">
            <Link href="/signup" className={`${PRIMARY} px-6 py-3 text-base shadow-lg shadow-primary/20`}>Start free</Link>
            <a href="#build" className={`${SECONDARY} px-6 py-3 text-base`}>Add your own habit</a>
          </div>
          <p className="mt-4 text-sm text-foreground/65">No card needed, and no adverts.</p>
        </div>
        <TodayPeek />
      </div>
    </section>
  )
}

/** The whole idea in one card: today's ticks, the streak, and the last three weeks. */
function TodayPeek() {
  const { habits, days, streak, kept, setValue, due, completed } = useDemo()
  const recent = Array.from({ length: 21 }, (_, i) => LAST_DAY - 20 + i)

  return (
    <div className="rounded-2xl border border-border-hover bg-background p-5 shadow-2xl shadow-blue-900/10">
      <div className="flex items-center justify-between gap-4">
        <div>
          <p className="text-lg font-bold">Today</p>
          <p className="text-sm text-foreground/65" aria-live="polite">
            {completed === due ? 'Everything done' : `${completed} of ${due} done`}
          </p>
        </div>
        <div className="flex items-center gap-2 rounded-full bg-gradient-to-br from-accent-warning to-orange-500 py-2 pl-3 pr-4 text-[#1d1d1f] shadow-lg shadow-accent-warning/20">
          <Flame className="h-5 w-5" aria-hidden />
          <span className="text-xl font-bold leading-none tabular-nums"><NumberFlow value={streak} /></span>
          <span className="text-xs font-semibold leading-tight">day<br />streak</span>
        </div>
      </div>

      <ul className="mt-4 space-y-2">
        {habits.slice(0, 4).map((h) => {
          const done = h.value >= h.target
          const counts = h.target > 1
          const rest = !isDue(h, LAST_DAY)
          return (
            <li key={h.id}>
              <button
                type="button"
                role={counts ? undefined : 'checkbox'}
                aria-checked={counts ? undefined : done}
                aria-label={counts ? `${h.name}, ${h.value} of ${h.target} ${h.unit}. ${done ? 'Start again' : 'Add one'}` : h.name}
                disabled={rest}
                onClick={() => setValue(h.id, counts && !done ? h.value + 1 : done ? 0 : h.target)}
                className={`flex w-full items-center gap-3 rounded-xl border p-3 text-left transition-colors ${FOCUS} ${
                  done ? 'border-accent-success/30 bg-accent-success/5' : 'border-border-hover hover:border-primary/40'
                }`}
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl" style={{ backgroundColor: `${h.color}20`, color: h.color }}>
                  <h.icon className="h-[18px] w-[18px]" aria-hidden />
                </span>
                <span className={`min-w-0 flex-1 truncate text-sm font-medium ${done ? 'text-foreground/70 line-through' : ''}`}>{h.name}</span>
                {rest && <span className="text-xs text-foreground/65">Rest day</span>}
                {counts && <span className="text-sm tabular-nums text-foreground/65">{h.value}/{h.target}</span>}
                {!rest && (
                  <span className={`flex h-7 w-7 items-center justify-center rounded-full border-2 transition-colors ${done ? 'border-accent-success bg-accent-success text-white' : 'border-foreground/25'}`}>
                    {done ? <Check className="h-4 w-4" strokeWidth={3} aria-hidden /> : counts && <Plus className="h-4 w-4" aria-hidden />}
                  </span>
                )}
              </button>
            </li>
          )
        })}
      </ul>

      <div className="mt-5 flex items-baseline justify-between gap-3 text-xs text-foreground/65">
        <span>Last three weeks</span>
        <span className="tabular-nums">{kept.toFixed(1)}% of the year kept</span>
      </div>
      <div className="mt-2 grid grid-cols-[repeat(21,minmax(0,1fr))] gap-1" aria-hidden>
        {recent.map((d) => (
          <i
            key={d}
            title={dateLabel(d)}
            className={`aspect-square rounded-[3px] transition-colors ${days[d] ? 'bg-accent-success' : 'bg-foreground/10'} ${d === LAST_DAY ? 'ring-2 ring-primary' : ''}`}
          />
        ))}
      </div>
    </div>
  )
}
