'use client'

import {
  memo,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
} from 'react'
import NumberFlow from '@number-flow/react'
import { useYear } from './YearContext'
import { LAST_DAY, MONTHS, MONTH_LENGTHS, MONTH_STARTS, dateLabel, monthOf } from './year'

const DATES = Array.from({ length: 31 }, (_, i) => i + 1)

const MonthRow = memo(function MonthRow({
  month,
  done,
  focusIndex,
}: {
  month: number
  /** One character per day, so memo can compare it by value. */
  done: string
  focusIndex: number
}) {
  return (
    <div role="row" className="hm-row" style={{ '--m': month + 1 } as CSSProperties}>
      <span role="rowheader" className="hm-month">
        {MONTHS[month]}
      </span>
      {Array.from({ length: MONTH_LENGTHS[month] }, (_, d) => {
        const index = MONTH_STARTS[month] + d
        const isDone = done[d] === '1'
        return (
          <button
            key={d}
            type="button"
            role="gridcell"
            data-day={index}
            data-done={isDone}
            data-today={index === LAST_DAY || undefined}
            tabIndex={index === focusIndex ? 0 : -1}
            aria-label={`${dateLabel(index)}, ${isDone ? 'done' : 'missed'}`}
            className="hm-cell"
            style={{ '--d': d + 1 } as CSSProperties}
          >
            <i aria-hidden />
          </button>
        )
      })}
    </div>
  )
})

export function Planner() {
  const { days, counts, edited, setDay, reset } = useYear()
  const [focusIndex, setFocusIndex] = useState(LAST_DAY)
  const gridRef = useRef<HTMLDivElement>(null)
  // The value being painted while the mouse is held down.
  const painting = useRef<boolean | null>(null)

  const today = counts[LAST_DAY]
  const missedToday = !days[LAST_DAY]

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
    // On narrow screens the planner is turned on its side: months run across.
    const turned = window.matchMedia('(max-width: 760px)').matches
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
    <div className="hm-planner" id="planner">
      <div className="hm-readout">
        <div className="hm-stat" data-zero={today.streak === 0}>
          <span className="hm-stat-label">Current streak</span>
          <span className="hm-stat-value">
            <NumberFlow value={today.streak} />
            <small>{today.streak === 1 ? 'day' : 'days'}</small>
          </span>
        </div>
        <div className="hm-stat">
          <span className="hm-stat-label">Year kept</span>
          <span className="hm-stat-value">
            <NumberFlow value={today.kept} format={{ minimumFractionDigits: 1, maximumFractionDigits: 1 }} />
            <small>%</small>
          </span>
        </div>
        <div className="hm-try">
          <button type="button" className="hm-btn hm-btn-hit" onClick={() => setDay(LAST_DAY, missedToday)}>
            {missedToday ? 'Put today back' : 'Miss today'}
          </button>
          <p>
            {missedToday
              ? 'The streak is gone. The year barely noticed.'
              : 'Press it, or remove any day below, and see which number panics.'}
            {edited && (
              <button type="button" className="hm-link" onClick={reset}>
                Reset the year
              </button>
            )}
          </p>
        </div>
        <p className="sr-only" aria-live="polite">
          {edited ? `Streak ${today.streak} days. ${today.kept.toFixed(1)} percent of the year kept.` : ''}
        </p>
      </div>

      <div
        ref={gridRef}
        role="grid"
        aria-label="A sample year. Each cell is one day, done or missed. Arrow keys move, Space changes a day."
        className="hm-grid"
        onPointerDown={onPointerDown}
        onPointerOver={onPointerOver}
        onClick={onClick}
        onKeyDown={onKeyDown}
      >
        <div className="hm-dates" aria-hidden>
          {DATES.map((d) => (
            <span key={d} style={{ '--d': d } as CSSProperties}>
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
              done={days
                .slice(start, end)
                .map((d) => (d ? '1' : '0'))
                .join('')}
              focusIndex={focusIndex >= start && focusIndex < end ? focusIndex : -1}
            />
          )
        })}
      </div>
    </div>
  )
}
