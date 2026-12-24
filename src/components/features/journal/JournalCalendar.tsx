'use client'

import { FileText } from 'lucide-react'
import { useState } from 'react'
import { MonthNav } from '@/components/features/habits/MonthNav'
import { Modal } from '@/components/ui/modal'
import { weekdayOf, type Day } from '@/lib/habits/day'
import { daysOf, longDay, monthOf, WEEKDAY_NAMES } from '@/lib/habits/words'
import type { Mood } from '@/lib/journal/types'
import { moodOf } from './moods'

export function JournalCalendar({ days, day, today, onClose, onChoose }: {
  days: ReadonlyMap<Day, Mood | null>
  day: Day
  today: Day
  onClose: () => void
  onChoose: (day: Day) => void
}) {
  const [month, setMonth] = useState(monthOf(day))
  const all = daysOf(month)
  return (
    <Modal title="Choose a day" subtitle="Days with an entry show your mood" onClose={onClose}>
      <div className="mb-3 flex justify-center"><MonthNav month={month} first="2000-01" last={monthOf(today)} onChange={setMonth} /></div>
      <div className="grid grid-cols-7 gap-1.5">
        {WEEKDAY_NAMES.map((name) => <span key={name} aria-hidden className="py-1 text-center text-xs text-foreground-muted">{name.slice(0, 3)}</span>)}
        {all.map((d, i) => {
          const has = days.has(d)
          const mood = moodOf(days.get(d) ?? null)
          const Icon = mood?.icon ?? FileText
          return (
            <button
              key={d} type="button" disabled={d > today} onClick={() => onChoose(d)} aria-current={d === day ? 'date' : undefined}
              aria-label={`${longDay(d)}${has ? `, ${mood ? mood.label.toLowerCase() : 'entry'}` : ''}`}
              style={i ? undefined : { gridColumnStart: weekdayOf(d) + 1 }}
              className={`flex aspect-square flex-col items-center justify-center gap-0.5 rounded-lg border text-sm transition-colors disabled:opacity-30 ${
                d === day ? 'border-primary bg-primary/10 font-semibold text-primary' : has ? 'border-border bg-surface text-foreground hover:border-primary/40' : 'border-transparent text-foreground-muted hover:bg-surface'
              }`}
            >
              {Number(d.slice(8))}
              <span className="flex h-3.5 items-center">{has && <Icon size={14} className={mood?.color ?? 'text-foreground-muted'} aria-hidden />}</span>
            </button>
          )
        })}
      </div>
    </Modal>
  )
}
