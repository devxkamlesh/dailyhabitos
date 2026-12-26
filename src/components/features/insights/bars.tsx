/** The charts of the Insights page. One colour, every value also in words, and orange only for the hardest one. */

import type { ReactNode } from 'react'

export interface Bar {
  key: string
  /** Under or beside the bar. */
  label: ReactNode
  /** 0 to 100, or null when there is nothing to show. */
  share: number | null
  /** Beside the bar. */
  value: string
  /** The whole story, for the pointer and for screen readers. */
  text: string
  hardest?: boolean
}

/** Bars side by side, for time. `lines` are the values at the top, the middle and the bottom. */
export function Columns({ bars, lines, label }: { bars: readonly Bar[]; lines: readonly [string, string, string]; label: string }) {
  // Fits seven labels on a phone.
  const every = Math.ceil(bars.length / 7)
  return (
    <div className="flex gap-2">
      <div aria-hidden className="flex h-44 shrink-0 flex-col justify-between text-right text-xs leading-none tabular-nums text-foreground-muted">
        {lines.map((line, i) => <span key={i} className="-my-1.5">{line}</span>)}
      </div>
      <div className="relative min-w-0 flex-1">
        <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 flex h-44 flex-col justify-between">
          {[0, 1, 2].map((i) => <span key={i} className="h-px bg-border-hover" />)}
        </div>
        <ul aria-label={label} className="flex">
          {bars.map((bar, i) => {
            const edge = i < bars.length / 4 ? 'left-0' : i >= (bars.length * 3) / 4 ? 'right-0' : 'left-1/2 -translate-x-1/2'
            // The newest one always has its label.
            const labelled = (bars.length - 1 - i) % every === 0
            return (
              <li key={bar.key} className="group relative min-w-0 flex-1">
                <span className="sr-only">{bar.text}</span>
                <span aria-hidden className="flex h-44 items-end justify-center px-px transition-colors group-hover:bg-foreground/[0.04]">
                  {bar.share !== null && (
                    <i className="block w-full max-w-6 rounded-t bg-primary transition-[height] duration-300" style={{ height: bar.share ? `${bar.share}%` : '2px', opacity: bar.share ? 1 : 0.35 }} />
                  )}
                </span>
                <span aria-hidden className="flex h-6 items-end justify-center overflow-visible whitespace-nowrap text-xs text-foreground-muted">{labelled && bar.label}</span>
                <span aria-hidden className={`pointer-events-none absolute bottom-full z-10 mb-2 hidden whitespace-nowrap rounded-xl border border-border-hover bg-card px-3 py-2 text-xs text-foreground shadow-xl group-hover:block ${edge}`}>
                  {bar.text}
                </span>
              </li>
            )
          })}
        </ul>
      </div>
    </div>
  )
}

/** Bars below each other, for things with a name. */
export function Rows({ bars, label }: { bars: readonly Bar[]; label: string }) {
  return (
    <ul aria-label={label} className="grid grid-cols-[max-content_minmax(0,1fr)_max-content] items-center gap-x-3 gap-y-3 text-sm">
      {bars.map((bar) => (
        <li key={bar.key} title={bar.text} className="col-span-3 grid grid-cols-subgrid items-center">
          <span className={`max-w-32 truncate ${bar.hardest ? 'font-semibold text-foreground' : 'text-foreground'}`}>{bar.label}</span>
          <span aria-hidden className="h-3 overflow-hidden rounded-r bg-foreground/[0.06]">
            <i className={`block h-full rounded-r transition-[width] duration-300 ${bar.hardest ? 'bg-accent-warning' : 'bg-primary'}`} style={{ width: `${bar.share ?? 0}%` }} />
          </span>
          <span className="text-right tabular-nums text-foreground-muted">{bar.value}</span>
        </li>
      ))}
    </ul>
  )
}

/** A few bars with their values on top, for the days of the week. */
export function Posts({ bars, label }: { bars: readonly Bar[]; label: string }) {
  return (
    <ul aria-label={label} className="flex gap-2 sm:gap-3">
      {bars.map((bar) => (
        <li key={bar.key} title={bar.text} className="min-w-0 flex-1 text-center text-xs">
          <span className="sr-only">{bar.text}</span>
          <span aria-hidden className="flex h-44 flex-col items-center justify-end gap-1.5">
            <span className="tabular-nums text-foreground-muted">{bar.value}</span>
            {/* A little room is left for the value above a full bar. */}
            <i
              className={`block w-full max-w-10 rounded-t transition-[height] duration-300 ${bar.share ? (bar.hardest ? 'bg-accent-warning' : 'bg-primary') : 'bg-foreground/15'}`}
              style={{ height: bar.share ? `${bar.share * 0.86}%` : '3px' }}
            />
          </span>
          <span aria-hidden className={`mt-2 block ${bar.hardest ? 'font-semibold text-foreground' : 'text-foreground-muted'}`}>{bar.label}</span>
        </li>
      ))}
    </ul>
  )
}
