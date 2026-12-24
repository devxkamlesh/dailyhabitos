'use client'

import { Check } from 'lucide-react'
import { useState } from 'react'
import { INPUT, MAIN_BUTTON, PLAIN_BUTTON, Result } from '@/components/features/settings/SettingBlock'
import { useHabits } from '@/components/providers/HabitsProvider'
import { HABIT_ICONS } from '@/lib/habits/icons'
import { EVERY_DAY, WEEKDAYS, WEEKENDS } from '@/lib/habits/rules'
import type { Habit, HabitInput } from '@/lib/habits/types'
import { firstDayOf, latestRules } from '@/lib/habits/words'
import { DayPicker } from './DayPicker'
import { ReminderTimes } from './ReminderTimes'
import { GROUPS, habitColors, NEW_HABIT, UNITS } from './habitFormConfig'

const chip = (on: boolean) =>
  `rounded-xl border px-3.5 py-2.5 text-sm font-medium transition-colors ${on ? 'border-primary bg-primary/10 text-primary' : 'border-border bg-card text-foreground-muted hover:border-primary/40 hover:text-foreground'}`

const Label = ({ children, optional }: { children: React.ReactNode; optional?: boolean }) => (
  <span className="mb-2 block text-sm font-medium text-foreground">
    {children} {optional && <span className="font-normal text-foreground-muted">(optional)</span>}
  </span>
)

const fromHabit = (habit: Habit): HabitInput => ({
  name: habit.name, note: habit.note, icon: habit.icon, color: habit.color, group: habit.group, kind: habit.kind, unit: habit.unit,
  weekdays: latestRules(habit).weekdays, target: latestRules(habit).target, startsOn: firstDayOf(habit), reminders: habit.reminders,
})

/** Adds a habit, or changes one when `habit` is given. */
export function HabitForm({ habit, onDone, onCancel }: { habit?: Habit; onDone: () => void; onCancel: () => void }) {
  const { today, create, update } = useHabits()
  const [input, setInput] = useState<HabitInput>(() => (habit ? fromHabit(habit) : { ...NEW_HABIT, startsOn: today }))
  const [target, setTarget] = useState(input.kind === 'number' ? String(input.target) : '')
  const [error, setError] = useState<string>()
  const [saving, setSaving] = useState(false)
  const set = (change: Partial<HabitInput>) => setInput((now) => ({ ...now, ...change }))
  const ownGroup = input.group !== null && !GROUPS.includes(input.group)

  const submit = async (event: React.FormEvent) => {
    event.preventDefault()
    const amount = input.kind === 'number' ? Math.round(Number(target)) : 1
    if (!input.name.trim()) return setError('Give the habit a name.')
    if (!(amount >= 1 && amount <= 1_000_000)) return setError('Say how much counts as done, for example 8.')
    if (!input.weekdays) return setError('Choose at least one day.')
    setSaving(true)
    setError(undefined)
    const next = { ...input, target: amount }
    const problem = await (habit ? update(habit.id, next) : create([next]))
    setSaving(false)
    if (problem) setError(problem)
    else onDone()
  }

  return (
    <form onSubmit={submit} className="space-y-6" noValidate>
      <label className="block">
        <Label>Name</Label>
        <input value={input.name} onChange={(e) => set({ name: e.target.value })} maxLength={100} autoFocus={!habit} placeholder="Read before bed" className={INPUT} />
      </label>

      <div>
        <Label>What counts as done?</Label>
        <div className="grid gap-2 sm:grid-cols-2" role="group" aria-label="What counts as done?">
          {([['yes_no', 'A tick', 'Did it, or did not.'], ['number', 'A number', 'Such as 8 glasses or 10 pages.']] as const).map(([kind, title, text]) => (
            <button
              key={kind} type="button" onClick={() => set({ kind })} aria-pressed={input.kind === kind}
              className={`rounded-xl border p-4 text-left transition-colors ${input.kind === kind ? 'border-primary bg-primary/10' : 'border-border bg-card hover:border-primary/40'}`}
            >
              <span className={`block text-sm font-medium ${input.kind === kind ? 'text-primary' : 'text-foreground'}`}>{title}</span>
              <span className="text-xs text-foreground-muted">{text}</span>
            </button>
          ))}
        </div>
        {input.kind === 'number' && (
          <div className="mt-3 grid grid-cols-2 gap-3">
            <label>
              <Label>How much</Label>
              <input type="number" inputMode="numeric" min={1} max={1_000_000} value={target} onChange={(e) => setTarget(e.target.value)} placeholder="8" className={INPUT} />
            </label>
            <label>
              <Label>Of what</Label>
              <input value={input.unit ?? ''} onChange={(e) => set({ unit: e.target.value })} maxLength={30} list="habit-units" placeholder="glasses" className={INPUT} />
              <datalist id="habit-units">{UNITS.map((unit) => <option key={unit} value={unit} />)}</datalist>
            </label>
          </div>
        )}
      </div>

      <div>
        <Label>On which days?</Label>
        <div className="mb-2 flex flex-wrap gap-2">
          {([['Every day', EVERY_DAY], ['Weekdays', WEEKDAYS], ['Weekends', WEEKENDS]] as const).map(([name, weekdays]) => (
            <button key={name} type="button" onClick={() => set({ weekdays })} aria-pressed={input.weekdays === weekdays} className={chip(input.weekdays === weekdays)}>
              {name}
            </button>
          ))}
        </div>
        <DayPicker value={input.weekdays} onChange={(weekdays) => set({ weekdays })} label="Days" />
        <p className="mt-2 text-xs text-foreground-muted">
          {habit ? 'New days count from now on. The days behind you keep the rules they had.' : 'The other days are rest days. They never break a streak.'}
        </p>
      </div>

      <div role="group" aria-label="Reminders">
        <Label optional>Reminders</Label>
        <ReminderTimes times={input.reminders ?? []} onChange={(reminders) => set({ reminders })} />
      </div>

      <div>
        <Label optional>Group</Label>
        <div className="flex flex-wrap gap-2">
          {GROUPS.map((group) => (
            <button key={group} type="button" onClick={() => set({ group: input.group === group ? null : group })} aria-pressed={input.group === group} className={chip(input.group === group)}>
              {group}
            </button>
          ))}
          <button type="button" onClick={() => set({ group: ownGroup ? null : '' })} aria-pressed={ownGroup} className={chip(ownGroup)}>My own</button>
        </div>
        {ownGroup && (
          <input value={input.group ?? ''} onChange={(e) => set({ group: e.target.value })} maxLength={40} autoFocus={!input.group} aria-label="Name of the group" placeholder="Family" className={`${INPUT} mt-2`} />
        )}
      </div>

      <div className="space-y-3">
        <Label>Colour and icon</Label>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Colour">
          {habitColors.map((color) => (
            <button
              key={color.value} type="button" onClick={() => set({ color: color.value })} aria-pressed={input.color === color.value} aria-label={color.label}
              style={{ backgroundColor: color.value }}
              className={`flex h-9 w-9 items-center justify-center rounded-xl text-white transition-transform ${input.color === color.value ? 'ring-2 ring-foreground ring-offset-2 ring-offset-background' : 'hover:scale-105'}`}
            >
              {input.color === color.value && <Check className="h-4 w-4" strokeWidth={3} aria-hidden />}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Icon">
          {Object.entries(HABIT_ICONS).map(([name, Icon]) => (
            <button
              key={name} type="button" onClick={() => set({ icon: name })} aria-pressed={input.icon === name} aria-label={name}
              className={`flex h-10 w-10 items-center justify-center rounded-xl border transition-colors ${input.icon === name ? 'border-primary bg-primary/10 text-primary' : 'border-border bg-card text-foreground-muted hover:text-foreground'}`}
            >
              <Icon className="h-4 w-4" aria-hidden />
            </button>
          ))}
        </div>
      </div>

      <label className="block">
        <Label optional>Why, or how</Label>
        <textarea value={input.note ?? ''} onChange={(e) => set({ note: e.target.value })} rows={2} maxLength={500} placeholder="Ten minutes is enough." className={INPUT} />
      </label>

      <label className="block">
        <Label>First day</Label>
        <input type="date" value={input.startsOn} max={today} min="2000-01-01" onChange={(e) => e.target.value && set({ startsOn: e.target.value })} className={INPUT} />
        <span className="mt-2 block text-xs text-foreground-muted">Did you start earlier? Choose that day, then fill in the days since in the month view.</span>
      </label>

      <Result error={error} />
      <div className="flex gap-3">
        <button type="button" onClick={onCancel} className={PLAIN_BUTTON}>Cancel</button>
        <button className={`${MAIN_BUTTON} flex-1`} disabled={saving}>{saving ? 'Saving' : habit ? 'Save' : 'Add habit'}</button>
      </div>
    </form>
  )
}
