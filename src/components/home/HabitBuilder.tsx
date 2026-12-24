'use client'

import { useState, type FormEvent } from 'react'
import { Check, Minus, Plus } from 'lucide-react'
import { habitColors } from '@/components/features/habits/habitFormConfig'
import { FOCUS, PRIMARY } from '@/components/site/ui'
import { MAX_HABITS, useDemo } from './DemoContext'
import { HABIT_ICONS, SCHEDULES, type Schedule } from './habits'

const IDEAS: { name: string; icon: string; color: string; schedule: Schedule; target?: number; unit?: string }[] = [
  { name: 'Walk after lunch', icon: 'Walking', color: '#14b8a6', schedule: 'daily' },
  { name: 'Practise guitar', icon: 'Music', color: '#f97316', schedule: 'weekends' },
  { name: 'Learn new words', icon: 'Language', color: '#8b5cf6', schedule: 'daily', target: 5, unit: 'words' },
  { name: 'Phone away by ten', icon: 'Phone', color: '#ec4899', schedule: 'daily' },
]

const pill = (selected: boolean) =>
  `rounded-xl border px-3 py-2 text-sm font-medium transition-colors ${FOCUS} ${
    selected ? 'border-primary bg-primary/10 text-foreground' : 'border-border-hover text-foreground/70 hover:border-primary/40 hover:text-foreground'
  }`

/** A short version of the app's "new habit" form. The habit it makes joins the sample account above. */
export function HabitBuilder() {
  const { habits, addHabit } = useDemo()
  const [name, setName] = useState('')
  const [icon, setIcon] = useState(HABIT_ICONS[0].label)
  const [color, setColor] = useState('#14b8a6')
  const [schedule, setSchedule] = useState<Schedule>('daily')
  const [counts, setCounts] = useState(false)
  const [target, setTarget] = useState(5)
  const [unit, setUnit] = useState('times')
  const [added, setAdded] = useState('')

  const full = habits.length >= MAX_HABITS
  const Icon = HABIT_ICONS.find((i) => i.label === icon)!.icon

  const fillFrom = (idea: (typeof IDEAS)[number]) => {
    setName(idea.name)
    setIcon(idea.icon)
    setColor(idea.color)
    setSchedule(idea.schedule)
    setCounts(Boolean(idea.target))
    setTarget(idea.target ?? 5)
    setUnit(idea.unit ?? 'times')
    setAdded('')
  }

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const clean = name.trim()
    if (!clean || full) return
    addHabit({ name: clean, group: 'Yours', icon: Icon, color, schedule, target: counts ? target : 1, unit: counts ? unit.trim() || 'times' : undefined })
    setAdded(clean)
    setName('')
  }

  return (
    <form id="build" onSubmit={submit} className="scroll-mt-20 rounded-2xl border border-border bg-gradient-to-br from-card to-surface p-5 md:p-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h3 className="text-xl font-bold">Add a habit of your own</h3>
          <p className="mt-1 text-foreground/70">Start from one of these, or type your own.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {IDEAS.map((idea) => (
            <button key={idea.name} type="button" onClick={() => fillFrom(idea)} className={`${pill(name === idea.name)} bg-card`}>{idea.name}</button>
          ))}
        </div>
      </div>

      <div className="mt-6 grid gap-x-10 gap-y-6 md:grid-cols-2">
        <div className="space-y-6">
          <label className="block">
            <span className="text-sm font-medium">Name</span>
            <span className="mt-2 flex items-center gap-3">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl" style={{ backgroundColor: `${color}20`, color }}>
                <Icon className="h-5 w-5" aria-hidden />
              </span>
              <input
                value={name}
                maxLength={40}
                onChange={(e) => { setName(e.target.value); setAdded('') }}
                placeholder="Walk after lunch"
                className="h-11 min-w-0 flex-1 rounded-xl border border-border-hover bg-card px-3 placeholder:text-foreground/50 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/30"
              />
            </span>
          </label>

          <fieldset>
            <legend className="text-sm font-medium">Icon</legend>
            <div className="mt-2 grid grid-cols-6 gap-2">
              {HABIT_ICONS.map(({ label, icon: I }) => (
                <button key={label} type="button" aria-label={label} aria-pressed={icon === label} onClick={() => setIcon(label)} className={`${pill(icon === label)} flex h-11 items-center justify-center !px-0`}>
                  <I className="h-5 w-5" aria-hidden />
                </button>
              ))}
            </div>
          </fieldset>
        </div>

        <div className="space-y-6">
          <fieldset>
            <legend className="text-sm font-medium">Days</legend>
            <div className="mt-2 flex flex-wrap gap-2">
              {SCHEDULES.map((s) => (
                <button key={s.value} type="button" aria-pressed={schedule === s.value} onClick={() => setSchedule(s.value)} className={`${pill(schedule === s.value)} h-11`}>{s.label}</button>
              ))}
            </div>
          </fieldset>

          <fieldset>
            <legend className="text-sm font-medium">Done when</legend>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <button type="button" aria-pressed={!counts} onClick={() => setCounts(false)} className={`${pill(!counts)} h-11`}>I tick it</button>
              <button type="button" aria-pressed={counts} onClick={() => setCounts(true)} className={`${pill(counts)} h-11`}>I reach a number</button>
              {counts && (
                <span className="flex h-11 items-center gap-1 rounded-xl border border-border-hover bg-card px-1">
                  <button type="button" aria-label="Lower the number" disabled={target <= 2} onClick={() => setTarget(target - 1)} className={`rounded-lg p-2 disabled:opacity-40 ${FOCUS}`}><Minus size={14} /></button>
                  <output className="min-w-6 text-center text-sm font-medium">{target}</output>
                  <button type="button" aria-label="Raise the number" disabled={target >= 20} onClick={() => setTarget(target + 1)} className={`rounded-lg p-2 disabled:opacity-40 ${FOCUS}`}><Plus size={14} /></button>
                  <input aria-label="Unit" value={unit} maxLength={12} onChange={(e) => setUnit(e.target.value)} className={`w-20 rounded-lg bg-transparent px-2 py-1 text-sm ${FOCUS}`} />
                </span>
              )}
            </div>
          </fieldset>

          <fieldset>
            <legend className="text-sm font-medium">Colour</legend>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {habitColors.map((c) => (
                <button key={c.value} type="button" aria-label={c.label} aria-pressed={color === c.value} onClick={() => setColor(c.value)} className={`flex h-9 w-9 items-center justify-center rounded-full ${FOCUS}`}>
                  <span className={`flex h-7 w-7 items-center justify-center rounded-full text-white ${color === c.value ? 'ring-2 ring-foreground/60 ring-offset-2 ring-offset-card' : ''}`} style={{ backgroundColor: c.value }}>
                    {color === c.value && <Check className="h-4 w-4" strokeWidth={3} aria-hidden />}
                  </span>
                </button>
              ))}
            </div>
          </fieldset>
        </div>
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-4">
        <button type="submit" disabled={full || !name.trim()} className={`${PRIMARY} px-5 py-2.5 disabled:opacity-40`}>
          <Plus className="h-4 w-4" aria-hidden />Add habit
        </button>
        <p className="text-sm text-foreground/70" role="status">
          {added ? `${added} is in the list above.` : full ? 'That is plenty for one sample account. Remove one to add another.' : ''}
        </p>
      </div>
    </form>
  )
}
