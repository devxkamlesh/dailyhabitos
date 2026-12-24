'use client'

import { memo, useRef, useState, type CSSProperties, type KeyboardEvent, type MouseEvent, type PointerEvent } from 'react'
import NumberFlow from '@number-flow/react'
import { CalendarCheck, Flame, type LucideIcon } from 'lucide-react'
import { useDemo } from './DemoContext'
import { LAST_DAY, MONTHS, MONTH_LENGTHS, MONTH_STARTS, dateLabel, monthOf } from './year'

const DATES = Array.from({ length: 31 }, (_, i) => i + 1)
const YESTERDAY = LAST_DAY - 1

// Phones turn the year on its side: months run across, dates run down.
const PLACE =
  '[grid-column:calc(var(--m)+1)] [grid-row:calc(var(--d)+1)] md:[grid-column:calc(var(--d)+1)] md:[grid-row:calc(var(--m)+1)]'
const place = (month: number, date: number) => ({ '--m': month, '--d': date }) as CSSProperties

const MonthRow = memo(function MonthRow({ month, done, focusIndex }: {
  month: number
  /** One character per day, so memo can compare it by value. */
  done: string
  focusIndex: number
}) {
  return (
    <div role="row" className="contents">
      <span role="rowheader" style={place(month + 1, 0)} className={`${PLACE} self-center text-center text-[10px] font-medium text-foreground/65 md:pr-2 md:text-left md:text-xs`}>
        {MONTHS[month]}
      </span>
      {Array.from({ length: MONTH_LENGTHS[month] }, (_, d) => {
        const index = MONTH_STARTS[month] + d
        const isDone = done[d] === '1'
        const isToday = index === LAST_DAY
        return (
          <button
            key={d}
            type="button"
            role="gridcell"
            data-day={index}
            tabIndex={index === focusIndex ? 0 : -1}
            aria-label={`${isToday ? 'Today' : dateLabel(index)}, ${isDone ? 'done' : isToday ? 'not done yet' : 'missed'}`}
            style={place(month + 1, d + 1)}
            className={`${PLACE} h-4 rounded-[4px] transition-colors hover:ring-2 hover:ring-primary/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary md:h-6 md:rounded-md ${
              isDone ? 'bg-accent-success' : 'bg-foreground/10'
            } ${isToday ? 'ring-2 ring-primary' : ''}`}
          />
        )
      })}
    </div>
  )
})

export function YearDemo() {
  const { days, streak, kept, edited, setDay, reset } = useDemo()
  const [focusIndex, setFocusIndex] = useState(LAST_DAY)
  const gridRef = useRef<HTMLDivElement>(null)
  // The value being painted while the mouse is held down.
  const painting = useRef<boolean | null>(null)
  const missedYesterday = !days[YESTERDAY]

  const dayFrom = (target: EventTarget): number | null => {
    const el = (target as HTMLElement).closest<HTMLElement>('[data-day]')
    return el ? Number(el.dataset.day) : null
  }

  const onPointerDown = (e: PointerEvent) => {
    // Touch goes through click, so that a swipe still scrolls the page.
    if (e.pointerType !== 'mouse' || e.button !== 0) return
    const index = dayFrom(e.target)
    if (index === null) return
    painting.current = !days[index]
    setDay(index, painting.current)
    setFocusIndex(index)
    window.addEventListener('pointerup', () => { painting.current = null }, { once: true })
  }

  const onPointerOver = (e: PointerEvent) => {
    if (painting.current === null) return
    const index = dayFrom(e.target)
    if (index !== null) setDay(index, painting.current)
  }

  const onClick = (e: MouseEvent) => {
    // Mouse presses were already handled on pointerdown. The keyboard has detail 0.
    if (e.detail !== 0 && (e.nativeEvent as globalThis.PointerEvent).pointerType === 'mouse') return
    const index = dayFrom(e.target)
    if (index === null) return
    setDay(index, !days[index])
    setFocusIndex(index)
  }

  const onKeyDown = (e: KeyboardEvent) => {
    const turned = window.matchMedia('(max-width: 767px)').matches
    const byDay = turned ? ['ArrowUp', 'ArrowDown'] : ['ArrowLeft', 'ArrowRight']
    const byMonth = turned ? ['ArrowLeft', 'ArrowRight'] : ['ArrowUp', 'ArrowDown']

    const month = monthOf(focusIndex)
    const date = focusIndex - MONTH_STARTS[month]
    const inMonth = (m: number) => MONTH_STARTS[m] + Math.min(date, MONTH_LENGTHS[m] - 1)

    let next: number
    if (e.key === byDay[0]) next = Math.max(0, focusIndex - 1)
    else if (e.key === byDay[1]) next = Math.min(LAST_DAY, focusIndex + 1)
    else if (e.key === byMonth[0]) next = inMonth(Math.max(0, month - 1))
    else if (e.key === byMonth[1]) next = inMonth(Math.min(11, month + 1))
    else if (e.key === 'Home') next = MONTH_STARTS[month]
    else if (e.key === 'End') next = MONTH_STARTS[month] + MONTH_LENGTHS[month] - 1
    else return

    e.preventDefault()
    setFocusIndex(next)
    gridRef.current?.querySelector<HTMLElement>(`[data-day="${next}"]`)?.focus()
  }

  return (
    <section id="year" aria-labelledby="year-title" className="scroll-mt-20 rounded-2xl border border-border bg-card p-5 md:p-6">
      <div className="flex flex-col gap-6 xl:flex-row xl:items-start xl:justify-between">
        <div className="max-w-xl">
          <h2 id="year-title" className="text-2xl font-bold">What one missed day costs</h2>
          <p className="mt-2 leading-relaxed text-foreground/70">
            Your streak goes back to zero, because that is what a streak is. The share of the year you kept hardly moves.
            Habitos shows you both. Miss yesterday and watch, or press any day below.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setDay(YESTERDAY, missedYesterday)}
              className="rounded-xl bg-primary px-4 py-2.5 text-sm font-medium text-white transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-card"
            >
              {missedYesterday ? 'Put yesterday back' : 'Miss yesterday'}
            </button>
            {edited && (
              <button
                type="button"
                onClick={reset}
                className="rounded-xl border border-border-hover px-4 py-2.5 text-sm font-medium transition-colors hover:bg-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                Reset the year
              </button>
            )}
          </div>
        </div>

        <div className="grid shrink-0 grid-cols-2 gap-4 xl:w-[26rem]">
          <Tile icon={Flame} tone="bg-accent-warning/10 text-accent-warning" label="Current streak" value={streak} unit={streak === 1 ? 'day' : 'days'} />
          <Tile icon={CalendarCheck} tone="bg-accent-success/10 text-accent-success" label="Year kept" value={kept} unit="%" decimals={1} />
        </div>
        <p className="sr-only" aria-live="polite">
          {edited ? `Streak ${streak} ${streak === 1 ? 'day' : 'days'}. ${kept.toFixed(1)} percent of the year kept.` : ''}
        </p>
      </div>

      <div
        ref={gridRef}
        role="grid"
        aria-label="A sample year. Each cell is one day, done or missed. Arrow keys move, Space changes a day."
        onPointerDown={onPointerDown}
        onPointerOver={onPointerOver}
        onClick={onClick}
        onKeyDown={onKeyDown}
        className="mt-6 grid select-none grid-cols-[1.25rem_repeat(12,minmax(0,1fr))] gap-[3px] md:grid-cols-[2.5rem_repeat(31,minmax(0,1fr))] md:gap-1"
      >
        <div className="contents" aria-hidden>
          {DATES.map((d) => (
            <span key={d} style={place(0, d)} className={`${PLACE} self-center text-center text-[10px] tabular-nums text-foreground/65`}>
              {d}
            </span>
          ))}
        </div>
        {MONTHS.map((name, m) => {
          const start = MONTH_STARTS[m]
          const end = start + MONTH_LENGTHS[m]
          return (
            <MonthRow
              key={name}
              month={m}
              done={days.slice(start, end).map((d) => (d ? '1' : '0')).join('')}
              focusIndex={focusIndex >= start && focusIndex < end ? focusIndex : -1}
            />
          )
        })}
      </div>

      <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-xs text-foreground/65">
        <li className="flex items-center gap-2"><i className="h-3.5 w-3.5 rounded bg-accent-success" />Done</li>
        <li className="flex items-center gap-2"><i className="h-3.5 w-3.5 rounded bg-foreground/10" />Missed</li>
        <li className="flex items-center gap-2"><i className="h-3.5 w-3.5 rounded ring-2 ring-inset ring-primary" />Today, filled when everything due is ticked</li>
      </ul>
    </section>
  )
}

function Tile({ icon: Icon, tone, label, value, unit, decimals = 0 }: {
  icon: LucideIcon
  tone: string
  label: string
  value: number
  unit: string
  decimals?: number
}) {
  return (
    <div className="rounded-2xl border border-border bg-gradient-to-br from-card to-surface p-5">
      <span className={`flex h-10 w-10 items-center justify-center rounded-xl ${tone}`}>
        <Icon size={20} aria-hidden />
      </span>
      <p className="mt-3 text-3xl font-bold tabular-nums">
        <NumberFlow value={value} format={{ minimumFractionDigits: decimals, maximumFractionDigits: decimals }} />
        <span className="ml-1 text-sm font-normal text-foreground/65">{unit}</span>
      </p>
      <p className="text-sm text-foreground/65">{label}</p>
    </div>
  )
}
