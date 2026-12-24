'use client'

import { WEEKDAY_NAMES } from '@/lib/habits/words'

/** Seven buttons, one for each weekday. */
export function DayPicker({ value, onChange, label }: { value: number; onChange: (weekdays: number) => void; label: string }) {
  return (
    <div className="grid grid-cols-7 gap-1.5" role="group" aria-label={label}>
      {WEEKDAY_NAMES.map((name, i) => {
        const on = Boolean(value & (1 << i))
        return (
          <button
            key={name} type="button" onClick={() => onChange(value ^ (1 << i))} aria-pressed={on} aria-label={name}
            className={`h-11 rounded-xl border text-xs font-medium transition-colors sm:text-sm ${on ? 'border-primary bg-primary text-white' : 'border-border bg-card text-foreground-muted hover:border-primary/40'}`}
          >
            {name.slice(0, 3)}
          </button>
        )
      })}
    </div>
  )
}
