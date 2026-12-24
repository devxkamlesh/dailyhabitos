'use client'

import { CheckCircle2, Minus, Plus, RotateCcw, TrendingUp, X } from 'lucide-react'
import { AnimatedStatCard } from '@/components/features/dashboard/AnimatedStatCard'
import { FOCUS, SectionHead } from '@/components/site/ui'
import { useDemo } from './DemoContext'
import { HabitBuilder } from './HabitBuilder'
import { SCHEDULES, STARTER_HABITS, isDue, type DemoHabit } from './habits'
import { LAST_DAY } from './year'

export function TodayDemo() {
  const { habits, due, completed, streak, focusMinutes, setValue, removeHabit } = useDemo()
  const percent = Math.round((completed / due) * 100)
  const left = due - completed

  return (
    <section id="today" aria-labelledby="today-title" className="scroll-mt-20 space-y-6">
      <SectionHead id="today-title" title="Open it, tick it, close it">
        This is the first screen you see each day. Tick a yes-or-no habit, or count up to a number.
      </SectionHead>

      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <AnimatedStatCard index={0} label="Completed" value={completed} suffix={`/${due}`} iconName="check" color="text-accent-success" bgColor="bg-accent-success/10" />
        <AnimatedStatCard index={1} label="Completion" value={percent} suffix="%" iconName="target" color="text-primary" bgColor="bg-primary/10" />
        <AnimatedStatCard index={2} label="Streak" value={streak} suffix={streak === 1 ? ' day' : ' days'} iconName="flame" color="text-accent-warning" bgColor="bg-accent-warning/10" />
        <AnimatedStatCard index={3} label="Focus" value={focusMinutes} suffix=" min" iconName="timer" color="text-accent-purple" bgColor="bg-accent-purple/10" />
      </div>

      <div className="rounded-2xl border border-border bg-card p-4">
        <div className="mb-2 flex items-center justify-between gap-4 text-sm font-medium">
          <span className="flex items-center gap-2">
            <TrendingUp size={16} className="text-foreground-muted" aria-hidden />
            <span aria-live="polite">{left === 0 ? 'Perfect day. Your streak just grew.' : `${left} left for a perfect day`}</span>
          </span>
          <span className="text-primary">{percent}%</span>
        </div>
        <div className="h-2 overflow-hidden rounded-full bg-surface">
          <div className="h-full rounded-full bg-primary transition-[width] duration-500" style={{ width: `${percent}%` }} />
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {habits.map((h) => (
          <HabitDemoCard
            key={h.id}
            habit={h}
            onChange={(value) => setValue(h.id, value)}
            onRemove={h.id >= STARTER_HABITS.length ? () => removeHabit(h.id) : undefined}
          />
        ))}
      </div>

      <HabitBuilder />
    </section>
  )
}

/** Looks like the app's HabitCard, without the server calls. */
function HabitDemoCard({ habit, onChange, onRemove }: { habit: DemoHabit; onChange: (value: number) => void; onRemove?: () => void }) {
  const { name, group, icon: Icon, color, value, target, unit } = habit
  const done = value >= target
  const counts = target > 1
  const rest = !isDue(habit, LAST_DAY)
  const bar = done ? 'var(--accent-success)' : color
  const toggle = () => onChange(done ? 0 : target)
  const step = `rounded-lg border border-border bg-surface p-2.5 transition-all hover:border-primary disabled:opacity-40 ${FOCUS}`

  return (
    <div className={`relative flex flex-col rounded-2xl border bg-card transition-all duration-200 hover:shadow-lg ${done ? 'border-accent-success/30' : 'border-border hover:border-primary/30'}`}>
      <div className="absolute bottom-4 left-0 top-4 w-1 rounded-full" style={{ backgroundColor: bar }} />
      <div className="flex flex-1 flex-col p-5 pl-6">
        <div className="mb-4 flex items-start gap-3">
          <button
            type="button"
            role="checkbox"
            aria-checked={done}
            aria-label={name}
            disabled={rest}
            onClick={toggle}
            className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 transition-all disabled:opacity-40 ${FOCUS} ${done ? 'border-accent-success bg-accent-success text-white' : 'border-foreground/25 hover:border-primary'}`}
          >
            {done && <CheckCircle2 size={14} aria-hidden />}
          </button>
          <div className="min-w-0 flex-1">
            <h3 className={`break-words font-medium leading-tight ${done ? 'text-foreground/60 line-through' : ''}`}>{name}</h3>
            <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs">
              <span className="flex items-center gap-1 rounded-md px-2 py-0.5 font-medium" style={{ backgroundColor: `${color}20` }}>
                <Icon size={11} style={{ color }} aria-hidden />
                {group}
              </span>
              <span className="text-foreground/65">{SCHEDULES.find((s) => s.value === habit.schedule)?.label}</span>
            </div>
          </div>
          {onRemove && (
            <button type="button" aria-label={`Remove ${name}`} onClick={onRemove} className={`-mr-2 -mt-2 rounded-lg p-2 text-foreground/65 hover:bg-surface hover:text-foreground ${FOCUS}`}>
              <X size={16} />
            </button>
          )}
        </div>

        {counts && (
          <div className="mb-4">
            <div className="mb-2 flex items-center justify-between text-xs">
              <span className="text-foreground/65">Progress</span>
              <span className="font-medium">{value}/{target} {unit}</span>
            </div>
            <div className="h-1.5 overflow-hidden rounded-full bg-surface">
              <div className="h-full rounded-full transition-all duration-300" style={{ width: `${(value / target) * 100}%`, backgroundColor: bar }} />
            </div>
          </div>
        )}

        <div className="mt-auto flex min-h-9 items-center justify-end">
          {rest ? (
            <p className="text-xs text-foreground/65">Rest day. It is due again on Saturday.</p>
          ) : counts ? (
            <div className="flex items-center gap-1">
              <button type="button" aria-label={`${name}: one less`} disabled={value === 0} onClick={() => onChange(value - 1)} className={step}>
                <Minus size={14} />
              </button>
              <output aria-live="polite" className="min-w-8 text-center text-sm font-medium">{value}</output>
              <button type="button" aria-label={`${name}: one more`} disabled={done} onClick={() => onChange(value + 1)} className={step}>
                <Plus size={14} />
              </button>
            </div>
          ) : (
            // The round checkbox above is the accessible control for this habit.
            <button
              type="button"
              tabIndex={-1}
              aria-hidden
              onClick={toggle}
              className={`flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium transition-all ${done ? 'bg-accent-success/10 text-foreground' : 'bg-primary text-white hover:opacity-90'}`}
            >
              {done ? <><RotateCcw size={14} />Undo</> : <><CheckCircle2 size={14} />Complete</>}
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
