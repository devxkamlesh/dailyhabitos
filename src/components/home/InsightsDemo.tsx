'use client'

import NumberFlow from '@number-flow/react'
import { CARD, SectionHead } from '@/components/site/ui'
import { useDemo } from './DemoContext'
import { DAYS_OF_WEEK, weekdayOf } from './habits'
import { MONTHS, MONTH_LENGTHS, MONTH_STARTS } from './year'

const LONG_DAYS = ['Mondays', 'Tuesdays', 'Wednesdays', 'Thursdays', 'Fridays', 'Saturdays', 'Sundays']

interface Bar { label: string; kept: number; total: number }
const share = (b: Bar) => (b.total ? (b.kept / b.total) * 100 : 0)
const weakest = (bars: Bar[]) => bars.reduce((low, b, i) => (share(b) < share(bars[low]) ? i : low), 0)

export function InsightsDemo() {
  const { days, counted } = useDemo()
  const past = days.slice(0, counted)

  const tally = (label: string, picked: boolean[]): Bar => ({ label, kept: picked.filter(Boolean).length, total: picked.length })
  const byDay = DAYS_OF_WEEK.map((label, w) => tally(label, past.filter((_, i) => weekdayOf(i) === w)))
  const byMonth = MONTHS.map((label, m) => tally(label, past.slice(MONTH_STARTS[m], MONTH_STARTS[m] + MONTH_LENGTHS[m])))
  const last30 = tally('Last 30 days', past.slice(-30))
  const low = weakest(byDay)
  const lowMonth = weakest(byMonth)

  return (
    <section id="insights" aria-labelledby="insights-title" className="scroll-mt-20">
      <SectionHead id="insights-title" title="Find out which day trips you up">
        Tick for a few weeks and patterns turn up. In this account, {LONG_DAYS[low]} slip most, and {MONTHS[lowMonth]} was the
        hardest month. Change some days above and these change too.
      </SectionHead>

      <div className="mt-6 grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)]">
        <div className={`${CARD} p-5 md:p-6`}>
          <h3 className="font-semibold">By day of the week</h3>
          <ul className="mt-5 space-y-3">
            {byDay.map((b, i) => (
              <li key={b.label} title={`${b.kept} of ${b.total} kept`} className="grid grid-cols-[2.25rem_1fr_2.75rem] items-center gap-2 text-sm">
                <span className={i === low ? 'font-semibold' : 'text-foreground/70'}>{b.label}</span>
                <span className="h-3 overflow-hidden rounded-r bg-foreground/[0.06]">
                  <i className={`block h-full rounded-r transition-[width] duration-300 ${i === low ? 'bg-accent-warning' : 'bg-primary'}`} style={{ width: `${share(b)}%` }} />
                </span>
                <span className="text-right tabular-nums text-foreground/70">{Math.round(share(b))}%</span>
              </li>
            ))}
          </ul>
        </div>

        <div className={`${CARD} flex flex-col p-5 md:p-6`}>
          <div className="flex items-start justify-between gap-4">
            <h3 className="font-semibold">By month</h3>
            <p className="text-right text-sm text-foreground/70">
              Last 30 days{' '}
              <span className="text-xl font-bold tabular-nums text-foreground"><NumberFlow value={Math.round(share(last30))} />%</span>
            </p>
          </div>
          <ul className="mt-6 grid flex-1 grid-cols-12 items-end gap-1 sm:gap-2">
            {byMonth.map((b, i) => (
              <li key={b.label} title={`${b.kept} of ${b.total} kept`} className="flex h-full min-h-48 flex-col items-center justify-end gap-1.5">
                <span className={`text-[10px] tabular-nums sm:text-xs ${i === lowMonth ? 'font-semibold' : 'text-foreground/65'}`}>{Math.round(share(b))}</span>
                <span className="flex w-full flex-1 items-end">
                  <i className={`mx-auto block w-full max-w-7 rounded-t transition-[height] duration-300 ${i === lowMonth ? 'bg-accent-warning' : 'bg-primary'}`} style={{ height: `${share(b)}%` }} />
                </span>
                <span className={`text-[10px] sm:text-xs ${i === lowMonth ? 'font-semibold' : 'text-foreground/65'}`}>{b.label}</span>
              </li>
            ))}
          </ul>
          <p className="mt-4 text-xs text-foreground/65">Days kept out of every hundred.</p>
        </div>
      </div>
    </section>
  )
}
