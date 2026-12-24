'use client'

import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import { Check, ChevronLeft, ChevronRight } from 'lucide-react'
import { CARD, FOCUS, SectionHead } from '@/components/site/ui'
import { useDemo } from './DemoContext'
import { DAYS_OF_WEEK, isDue, isTicked, weekdayOf } from './habits'
import { LAST_DAY, MONTH_LENGTHS, MONTH_STARTS, dateLabel } from './year'

const NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

export function MonthDemo() {
  const { habits, ticks, setTick, counted } = useDemo()
  const [month, setMonth] = useState(11)
  // One stop for the Tab key; arrow keys move from there.
  const [spot, setSpot] = useState({ row: 0, day: LAST_DAY })
  const scroller = useRef<HTMLDivElement>(null)

  const days = Array.from({ length: MONTH_LENGTHS[month] }, (_, i) => MONTH_STARTS[month] + i)

  // Narrow screens open on today rather than on the 1st.
  useEffect(() => {
    if (scroller.current) scroller.current.scrollLeft = month === 11 ? scroller.current.scrollWidth : 0
  }, [month])

  const change = (to: number) => {
    setMonth(to)
    setSpot({ row: 0, day: to === 11 ? LAST_DAY : MONTH_STARTS[to] })
  }

  const move = (e: KeyboardEvent) => {
    const steps: Record<string, [number, number]> = { ArrowLeft: [0, -1], ArrowRight: [0, 1], ArrowUp: [-1, 0], ArrowDown: [1, 0] }
    const step = steps[e.key]
    if (!step) return
    e.preventDefault()
    const row = Math.max(0, Math.min(habits.length - 1, spot.row + step[0]))
    const day = Math.max(days[0], Math.min(days[days.length - 1], spot.day + step[1]))
    setSpot({ row, day })
    scroller.current?.querySelector<HTMLElement>(`[data-cell="${row}:${day}"]`)?.focus()
  }

  return (
    <section id="month" aria-labelledby="month-title" className="scroll-mt-20">
      <SectionHead id="month-title" title="The whole month on one page">
        One row for each habit. A dot is a rest day: nothing was due, so nothing was missed. Press a square to change it.
      </SectionHead>

      <div className={`${CARD} mt-6 p-4 md:p-6`}>
        <div className="flex items-center justify-between gap-4">
          <h3 className="text-lg font-bold" aria-live="polite">{NAMES[month]}</h3>
          <div className="flex gap-2">
            {([[-1, 'Previous month', ChevronLeft], [1, 'Next month', ChevronRight]] as const).map(([step, label, Icon]) => (
              <button
                key={label}
                type="button"
                aria-label={label}
                disabled={month + step < 0 || month + step > 11}
                onClick={() => change(month + step)}
                className={`flex h-10 w-10 items-center justify-center rounded-xl border border-border-hover transition-colors hover:bg-surface disabled:opacity-30 ${FOCUS}`}
              >
                <Icon className="h-5 w-5" />
              </button>
            ))}
          </div>
        </div>

        <div ref={scroller} className="scrollbar-hide relative mt-4 overflow-x-auto" onKeyDown={move}>
          <table className="w-full border-separate border-spacing-x-0 border-spacing-y-1.5 text-sm">
            <caption className="sr-only">{NAMES[month]} in the sample account. Arrow keys move between squares, Space changes one.</caption>
            <thead>
              <tr>
                <th scope="col" className="sticky left-0 z-10 bg-card pr-3 text-left text-xs font-medium text-foreground/65">Habit</th>
                {days.map((d, i) => (
                  <th key={d} scope="col" className={`min-w-7 text-center text-[11px] font-medium leading-tight tabular-nums ${d === LAST_DAY ? 'text-primary' : 'text-foreground/65'}`}>
                    <span className="block font-normal opacity-80" aria-hidden>{DAYS_OF_WEEK[weekdayOf(d)][0]}</span>
                    {i + 1}
                  </th>
                ))}
                <th scope="col" className="pl-3 text-right text-xs font-medium text-foreground/65">Kept</th>
              </tr>
            </thead>
            <tbody>
              {habits.map((h, row) => {
                const due = days.filter((d) => isDue(h, d) && (d < counted || isTicked(h, d, ticks)))
                const done = due.filter((d) => isTicked(h, d, ticks)).length
                return (
                  <tr key={h.id}>
                    <th scope="row" className="sticky left-0 z-10 max-w-28 bg-card pr-3 text-left font-medium sm:max-w-44">
                      <span className="flex items-center gap-2">
                        <h.icon className="hidden h-4 w-4 shrink-0 sm:block" style={{ color: h.color }} aria-hidden />
                        <span className="truncate text-xs sm:text-sm">{h.name}</span>
                      </span>
                    </th>
                    {days.map((d) => {
                      const due = isDue(h, d)
                      const ticked = due && isTicked(h, d, ticks)
                      const state = d < h.since ? 'before you added it' : !due ? 'rest day' : ticked ? 'done' : d === LAST_DAY ? 'not done yet' : 'missed'
                      return (
                        <td key={d} className={`p-0 text-center ${d === LAST_DAY ? 'rounded-lg bg-primary/10' : ''}`}>
                          <button
                            type="button"
                            data-cell={`${row}:${d}`}
                            tabIndex={spot.row === row && spot.day === d ? 0 : -1}
                            aria-disabled={!due}
                            aria-label={`${h.name}, ${d === LAST_DAY ? 'today' : dateLabel(d)}: ${state}`}
                            onFocus={() => setSpot({ row, day: d })}
                            onClick={() => due && setTick(h, d, !ticked)}
                            className={`mx-auto flex h-6 w-6 items-center justify-center rounded-md transition-colors ${FOCUS} ${
                              ticked ? 'bg-accent-success text-white hover:opacity-80'
                              : !due ? 'cursor-default'
                              : d === LAST_DAY ? 'border-2 border-primary hover:bg-primary/20' : 'bg-foreground/10 hover:bg-foreground/20'
                            }`}
                          >
                            {ticked ? <Check className="h-3.5 w-3.5" strokeWidth={3} aria-hidden /> : !due && d >= h.since && <i className="h-1.5 w-1.5 rounded-full bg-foreground/25" />}
                          </button>
                        </td>
                      )
                    })}
                    <td className="whitespace-nowrap pl-3 text-right text-xs tabular-nums text-foreground/70">
                      {due.length ? `${done}/${due.length}` : 'New'}
                    </td>
                  </tr>
                )
              })}
              <tr>
                <th scope="row" className="sticky left-0 z-10 bg-card pr-3 text-left align-bottom text-xs font-medium text-foreground/65">Each day</th>
                {days.map((d) => {
                  const due = habits.filter((h) => isDue(h, d))
                  const share = due.filter((h) => isTicked(h, d, ticks)).length / due.length
                  return (
                    <td key={d} className="h-12 px-[3px] pt-2 align-bottom">
                      <span className="sr-only">{Math.round(share * 100)}%</span>
                      <span aria-hidden title={`${dateLabel(d)}: ${Math.round(share * 100)}%`} className="flex h-10 items-end">
                        <i className={`block w-full rounded-t transition-[height] duration-300 ${d === LAST_DAY ? 'bg-primary' : 'bg-primary/40'}`} style={{ height: `${Math.max(5, share * 100)}%` }} />
                      </span>
                    </td>
                  )
                })}
                <td />
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </section>
  )
}
