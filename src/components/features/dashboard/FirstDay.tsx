'use client'

import { ArrowLeft, ArrowRight, Check, Plus } from 'lucide-react'
import { useState } from 'react'
import { DayPicker } from '@/components/features/habits/DayPicker'
import { COMMON_HABITS, NEW_HABIT } from '@/components/features/habits/habitFormConfig'
import { HabitIcon } from '@/components/features/habits/HabitIcon'
import { INPUT, MAIN_BUTTON, PLAIN_BUTTON, Result } from '@/components/features/settings/SettingBlock'
import { useHabits } from '@/components/providers/HabitsProvider'
import type { HabitInput } from '@/lib/habits/types'
import { daysInWords } from '@/lib/habits/words'
import { TodayHabits } from './TodayHabits'

const STEPS = ['Pick', 'Days', 'First tick']
const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase()

/** For somebody without habits: pick a few, choose the days, tick the first one. */
export function FirstDay({ name, onDone }: { name: string; onDone: () => void }) {
  const { create, habits, streak } = useHabits()
  const [step, setStep] = useState(0)
  const [options, setOptions] = useState(COMMON_HABITS)
  const [picked, setPicked] = useState<HabitInput[]>([])
  const [own, setOwn] = useState('')
  const [error, setError] = useState<string>()
  const [saving, setSaving] = useState(false)
  const ticked = habits.some((habit) => habit.amounts.size > 0) || streak.current > 0

  const isPicked = (habit: HabitInput) => picked.some((p) => same(p.name, habit.name))
  const pick = (habit: HabitInput) =>
    setPicked((now) => (now.some((p) => same(p.name, habit.name)) ? now.filter((p) => !same(p.name, habit.name)) : [...now, habit]))
  const addOwn = (event: React.FormEvent) => {
    event.preventDefault()
    const typed = own.trim()
    if (!typed) return
    const habit = options.find((o) => same(o.name, typed)) ?? { ...NEW_HABIT, name: typed }
    if (!options.includes(habit)) setOptions([...options, habit])
    if (!isPicked(habit)) setPicked([...picked, habit])
    setOwn('')
  }
  const save = async () => {
    if (picked.some((habit) => !habit.weekdays)) return setError('Choose at least one day for each.')
    setSaving(true)
    const problem = await create(picked)
    setSaving(false)
    setError(problem)
    if (!problem) setStep(2)
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6 pb-8">
      <div>
        <ol className="mb-5 flex gap-2" aria-label="Steps">
          {STEPS.map((title, i) => (
            <li key={title} aria-current={i === step ? 'step' : undefined} className="flex-1">
              <span className={`block h-1.5 rounded-full transition-colors ${i <= step ? 'bg-primary' : 'bg-border'}`} />
              <span className={`mt-1.5 block text-xs ${i === step ? 'font-medium text-foreground' : 'text-foreground-muted'}`}>{title}</span>
            </li>
          ))}
        </ol>
        <h1 className="text-2xl font-bold text-foreground">
          {step === 0 ? `Welcome, ${name}. What would you like to do?` : step === 1 ? 'On which days?' : ticked ? 'That is all there is to it' : 'Done one already today?'}
        </h1>
        <p className="mt-1 text-sm text-foreground-muted">
          {step === 0 ? 'Two or three is plenty to begin with. You can change everything later.'
            : step === 1 ? 'The other days are rest days. They never break a streak.'
            : ticked ? 'Come back tomorrow and tick again.' : 'Tap the circle to tick it. Tap again to undo.'}
        </p>
      </div>

      {step === 0 && (
        <>
          <ul className="grid gap-2 sm:grid-cols-2">
            {options.map((habit) => {
              const on = isPicked(habit)
              return (
                <li key={habit.name}>
                  <button
                    type="button" onClick={() => pick(habit)} aria-pressed={on}
                    className={`flex w-full items-center gap-3 rounded-xl border p-3 text-left transition-colors ${on ? 'border-primary bg-primary/10' : 'border-border bg-card hover:border-primary/40'}`}
                  >
                    <HabitIcon icon={habit.icon} color={habit.color} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium text-foreground">{habit.name}</span>
                      <span className="block truncate text-xs text-foreground-muted">
                        {habit.kind === 'number' ? `${habit.target} ${habit.unit}` : daysInWords(habit.weekdays)}
                      </span>
                    </span>
                    {on && <Check className="h-5 w-5 shrink-0 text-primary" aria-hidden />}
                  </button>
                </li>
              )
            })}
          </ul>
          <form onSubmit={addOwn} className="flex gap-2">
            <input value={own} onChange={(e) => setOwn(e.target.value)} maxLength={100} aria-label="Your own habit" placeholder="Or type your own" className={INPUT} />
            <button className={PLAIN_BUTTON} disabled={!own.trim()}><Plus className="h-4 w-4" aria-hidden /> Add</button>
          </form>
          <button type="button" className={`${MAIN_BUTTON} sticky bottom-0 z-10 w-full shadow-lg disabled:opacity-100 disabled:bg-surface-secondary disabled:text-foreground-muted`} disabled={!picked.length} onClick={() => setStep(1)}>
            {picked.length ? `Next, with ${picked.length}` : 'Pick at least one'} <ArrowRight className="h-4 w-4" aria-hidden />
          </button>
        </>
      )}

      {step === 1 && (
        <>
          <ul className="space-y-3">
            {picked.map((habit) => (
              <li key={habit.name} className="space-y-3 rounded-2xl border border-border bg-card p-4">
                <div className="flex items-center gap-3">
                  <HabitIcon icon={habit.icon} color={habit.color} />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-foreground">{habit.name}</p>
                    <p className="text-xs text-foreground-muted">{habit.weekdays ? daysInWords(habit.weekdays) : 'No days yet'}</p>
                  </div>
                </div>
                <DayPicker
                  label={`Days for ${habit.name}`} value={habit.weekdays}
                  onChange={(weekdays) => setPicked((now) => now.map((h) => (h.name === habit.name ? { ...h, weekdays } : h)))}
                />
              </li>
            ))}
          </ul>
          <Result error={error} />
          <div className="flex gap-3">
            <button type="button" className={PLAIN_BUTTON} onClick={() => setStep(0)}><ArrowLeft className="h-4 w-4" aria-hidden /> Back</button>
            <button type="button" className={`${MAIN_BUTTON} flex-1`} disabled={saving} onClick={() => void save()}>{saving ? 'Saving' : 'Start'}</button>
          </div>
        </>
      )}

      {step === 2 && (
        <>
          <TodayHabits />
          <button type="button" className={`${ticked ? MAIN_BUTTON : PLAIN_BUTTON} w-full`} onClick={onDone}>
            {ticked ? 'Go to my dashboard' : 'Not yet, show my dashboard'}
          </button>
        </>
      )}
    </div>
  )
}
