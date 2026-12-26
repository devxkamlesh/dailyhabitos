'use client'

import { FileText } from 'lucide-react'
import { useState } from 'react'
import { MonthNav } from '@/components/features/habits/MonthNav'
import { weekdayOf, type Day } from '@/lib/habits/day'
import { daysOf, longDay, monthOf, WEEKDAY_NAMES } from '@/lib/habits/words'
import type { Mood } from '@/lib/journal/types'
import { moodOf } from './moods'

/** A month with the mood of each day. Beside the page on a computer, and in a pop-up on a phone. */
export function JournalCalendar({ days, day, today, onChoose }: {
  days: ReadonlyMap<Day, Mood | null>
  day: Day
  today: Day
  onChoose: (day: Day) => void
}) {
  const [month, setMonth] = useState(monthOf(day))
  // Follows the page when another day is opened there.
  const [shown, setShown] = useState(day)
  if (shown !== day) {
    setShown(day)
    setMonth(monthOf(day))
  }

  return (
    <>
      <div className="mb-3 flex justify-center"><MonthNav month={month} first="2000-01" last={monthOf(today)} onChange={setMonth} /></div>
      <div className="grid grid-cols-7 gap-1">
        {WEEKDAY_NAMES.map((name) => <span key={name} aria-hidden className="pb-1 text-center text-xs text-foreground-muted">{name.slice(0, 2)}</span>)}
        {daysOf(month).map((d, i) => {
          const has = days.has(d)
          const mood = moodOf(days.get(d) ?? null)
          const Icon = mood?.icon ?? FileText
          return (
            <button
              key={d} type="button" disabled={d > today} onClick={() => onChoose(d)} aria-current={d === day ? 'date' : undefined}
              aria-label={`${longDay(d)}${has ? `, ${mood ? mood.label.toLowerCase() : 'entry'}` : ''}`}
              style={i ? undefined : { gridColumnStart: weekdayOf(d) + 1 }}
              className={`flex aspect-square min-w-0 flex-col items-center justify-center gap-0.5 rounded-lg text-xs tabular-nums transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:opacity-30 ${
                has ? `${mood?.tint ?? 'bg-foreground/10'} text-foreground hover:brightness-95` : 'text-foreground-muted enabled:hover:bg-surface'
              } ${d === day ? 'font-bold !text-foreground outline outline-2 outline-primary' : ''}`}
            >
              {Number(d.slice(8))}
              {has && <Icon size={13} className={mood?.color ?? 'text-foreground-muted'} aria-hidden />}
            </button>
          )
        })}
      </div>
    </>
  )
}
