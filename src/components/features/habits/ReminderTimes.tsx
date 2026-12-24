'use client'

import { Plus, X } from 'lucide-react'
import { ReminderSwitch } from '@/components/features/phone/ReminderSwitch'
import { INPUT, PLAIN_BUTTON } from '@/components/features/settings/SettingBlock'
import { MAX_REMINDERS } from '@/lib/reminders/times'

/** The first time is a morning, and each next one is a few hours later. */
const suggest = (times: string[]) => ['08:00', '12:00', '18:00', '21:00', '07:00'].find((time) => !times.includes(time)) ?? '10:00'

/** The times a habit reminds at. */
export function ReminderTimes({ times, onChange }: { times: string[]; onChange: (times: string[]) => void }) {
  return (
    <div className="space-y-3">
      {times.length > 0 && (
        <ul className="flex flex-wrap gap-2">
          {times.map((time, i) => (
            <li key={i} className="relative w-36">
              <input
                type="time" required value={time} aria-label={`Reminder ${i + 1}`} className={`${INPUT} pr-10`}
                onChange={(event) => event.target.value && onChange(times.map((t, n) => (n === i ? event.target.value : t)))}
              />
              <button
                type="button" onClick={() => onChange(times.filter((_, n) => n !== i))} aria-label={`Remove reminder ${i + 1}`}
                className="absolute right-1 top-1/2 -translate-y-1/2 rounded-lg bg-surface p-2 text-foreground-muted hover:text-foreground"
              >
                <X className="h-4 w-4" aria-hidden />
              </button>
            </li>
          ))}
        </ul>
      )}
      {times.length < MAX_REMINDERS && (
        <button type="button" onClick={() => onChange([...times, suggest(times)])} className={PLAIN_BUTTON}>
          <Plus className="h-4 w-4" aria-hidden /> {times.length ? 'Another time' : 'Add a time'}
        </button>
      )}
      <p className="text-xs text-foreground-muted">Only on days when it is due, and silent once it is done.</p>
      {times.length > 0 && <ReminderSwitch short />}
    </div>
  )
}
