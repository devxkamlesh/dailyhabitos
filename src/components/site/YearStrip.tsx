'use client'

import { useSyncExternalStore } from 'react'

const DAY = 86_400_000
const noUpdates = () => () => {}

/** The current year as squares, one per day, up to the visitor's own today. */
export function YearStrip() {
  // Empty on the server, which does not know the visitor's date.
  const today = useSyncExternalStore(noUpdates, () => new Date().toDateString(), () => '')
  const now = today ? dayOfYear(new Date(today)) : null
  const left = now ? now.total - now.day : 0

  return (
    <div>
      <p className="text-xl font-bold tracking-tight md:text-2xl">
        {now ? `Today is day ${now.day} of ${now.year}.` : 'Today is a good day to start.'}{' '}
        <span className="text-foreground/70">
          {!now || left === 0 ? 'A new square is waiting.' : `${left} ${left === 1 ? 'square' : 'squares'} left to fill.`}
        </span>
      </p>
      <div aria-hidden className="mt-5 grid grid-flow-col grid-rows-[repeat(14,minmax(0,1fr))] gap-[3px] md:grid-rows-[repeat(7,minmax(0,1fr))] md:gap-1">
        {Array.from({ length: now?.total ?? 365 }, (_, i) => (
          <i
            key={i}
            className={`aspect-square rounded-[2px] md:rounded-[4px] ${
              now && i + 1 === now.day ? 'bg-primary ring-2 ring-primary/30' : now && i + 1 < now.day ? 'bg-foreground/20' : 'bg-foreground/[0.06]'
            }`}
          />
        ))}
      </div>
    </div>
  )
}

function dayOfYear(d: Date) {
  const year = d.getFullYear()
  const start = Date.UTC(year, 0, 1)
  return {
    year,
    day: Math.round((Date.UTC(year, d.getMonth(), d.getDate()) - start) / DAY) + 1,
    total: Math.round((Date.UTC(year + 1, 0, 1) - start) / DAY),
  }
}
