'use client'

import { useEffect, useState } from 'react'
import { INPUT, MAIN_BUTTON, PLAIN_BUTTON, Result } from '@/components/features/settings/SettingBlock'
import { useHabits } from '@/components/providers/HabitsProvider'
import { Modal } from '@/components/ui/modal'
import { api } from '@/lib/api/client'
import type { Day } from '@/lib/habits/day'
import type { Habit } from '@/lib/habits/types'
import { longDay, targetOn } from '@/lib/habits/words'

/** One habit on one day: how much was done, and a note. */
export function DayDialog({ habit, day, onClose }: { habit: Habit; day: Day; onClose: (noteChanged: boolean) => void }) {
  const { tick, saveNote } = useHabits()
  const target = targetOn(habit, day)
  const before = habit.amounts.get(day) ?? 0
  const [amount, setAmount] = useState(String(before))
  /** What is saved now. Nothing until it has been looked up, so that an empty box cannot wipe a note. */
  const [saved, setSaved] = useState<string>()
  const [note, setNote] = useState('')
  const [error, setError] = useState<string>()
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    let open = true
    void api.habits.notes(habit.id).then(({ success, data }) => {
      if (!open) return
      if (!success || !data) return setError('The note could not be loaded. The rest still works.')
      const found = data.find((n) => n.day === day)?.note ?? ''
      setSaved(found)
      setNote(found)
    })
    return () => {
      open = false
    }
  }, [habit.id, day])

  const save = async (event: React.FormEvent) => {
    event.preventDefault()
    const next = Math.min(1_000_000, Math.max(0, Math.round(Number(amount)) || 0))
    if (next !== before) tick(habit, day, next)
    const changed = saved !== undefined && note.trim() !== saved
    if (changed) {
      setSaving(true)
      const problem = await saveNote(habit, day, note.trim())
      setSaving(false)
      if (problem) return setError(problem)
    }
    onClose(changed)
  }

  return (
    <Modal title={habit.name} subtitle={longDay(day)} onClose={() => onClose(false)}>
      <form onSubmit={save} className="space-y-5">
        {habit.kind === 'number' ? (
          <label className="block space-y-2">
            <span className="text-sm font-medium text-foreground">How much ({habit.unit ?? 'amount'})</span>
            <div className="flex gap-2">
              <input
                type="number" inputMode="numeric" min={0} max={1_000_000} step={1} value={amount}
                onChange={(event) => setAmount(event.target.value)} onFocus={(event) => event.target.select()} className={INPUT}
              />
              <button type="button" onClick={() => setAmount(String(target))} className={`${PLAIN_BUTTON} shrink-0 whitespace-nowrap`}>
                All {target.toLocaleString('en-US')}
              </button>
            </div>
          </label>
        ) : (
          <div className="grid grid-cols-2 gap-2" role="group" aria-label="Was it done?">
            {[['Done', String(target)], ['Not done', '0']].map(([label, value]) => (
              <button
                key={label} type="button" onClick={() => setAmount(value)} aria-pressed={amount === value}
                className={`rounded-xl border px-4 py-3 text-sm font-medium transition-colors ${amount === value ? 'border-primary bg-primary/10 text-primary' : 'border-border bg-card text-foreground-muted hover:text-foreground'}`}
              >
                {label}
              </button>
            ))}
          </div>
        )}
        <label className="block space-y-2">
          <span className="text-sm font-medium text-foreground">Note <span className="font-normal text-foreground-muted">(optional)</span></span>
          <textarea
            value={note} onChange={(event) => setNote(event.target.value)} rows={3} maxLength={1000}
            disabled={saved === undefined} placeholder="How did it go?" className={INPUT}
          />
        </label>
        <Result error={error} />
        <button className={`${MAIN_BUTTON} w-full`} disabled={saving}>{saving ? 'Saving' : 'Save'}</button>
      </form>
    </Modal>
  )
}
