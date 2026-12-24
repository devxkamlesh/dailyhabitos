'use client'

import Link from 'next/link'
import NumberFlow from '@number-flow/react'
import {
  Activity, CheckCircle2, GraduationCap, Heart, Minus, Plus, RotateCcw, TrendingUp, type LucideIcon,
} from 'lucide-react'
import { AnimatedStatCard } from '@/components/features/dashboard/AnimatedStatCard'
import { HABIT_COUNT, WATER_TARGET, useDemo } from './DemoContext'

const percent = (completed: number) => Math.round((completed / HABIT_COUNT) * 100)

export function HomeHero() {
  const { streak } = useDemo()
  return (
    <section className="relative overflow-hidden rounded-2xl border border-border bg-gradient-to-r from-blue-500/20 via-cyan-500/10 to-sky-500/5 px-5 py-10 sm:px-8 md:py-14">
      <div className="flex items-center justify-between gap-8">
        <div className="max-w-2xl">
          <h1 className="text-4xl font-bold leading-[1.08] tracking-tight sm:text-5xl xl:text-6xl">
            Miss a day. <span className="block text-primary">Keep the year.</span>
          </h1>
          <p className="mt-5 max-w-xl text-base leading-relaxed text-foreground/75 md:text-lg">
            Habitos is a free habit tracker that counts every day you show up, so one bad Tuesday stays one bad Tuesday.
            This page is the app with a sample account in it. Go on, tick something.
          </p>
          <div className="mt-7 flex flex-wrap items-center gap-3">
            <Link
              href="/signup"
              className="rounded-xl bg-primary px-6 py-3 text-base font-medium text-white shadow-lg shadow-primary/20 transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
            >
              Start free
            </Link>
            <a
              href="#today"
              className="rounded-xl border border-border-hover bg-card px-6 py-3 text-base font-medium transition-colors hover:bg-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              Try it here
            </a>
          </div>
          <p className="mt-4 text-sm text-foreground/65">No card needed, and no adverts.</p>
        </div>

        <div className="mr-4 hidden shrink-0 flex-col items-center gap-3 md:flex">
          <div className="relative">
            <div className="absolute inset-0 rounded-full bg-accent-warning/30 blur-2xl" />
            <div className="relative flex h-36 w-36 items-center justify-center rounded-full bg-gradient-to-br from-accent-warning to-orange-500 text-5xl font-bold text-white shadow-lg xl:h-44 xl:w-44 xl:text-6xl">
              <NumberFlow value={streak} />
            </div>
          </div>
          <span className="text-sm font-medium text-foreground/65">day streak</span>
        </div>
      </div>
    </section>
  )
}

export function TodayDemo() {
  const { stretch, read, water, setStretch, setRead, setWater, completed, streak, focusMinutes } = useDemo()
  const waterDone = water >= WATER_TARGET
  const left = HABIT_COUNT - completed

  return (
    <section id="today" aria-labelledby="today-title" className="scroll-mt-20 space-y-6">
      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <AnimatedStatCard index={0} label="Completed" value={completed} suffix={`/${HABIT_COUNT}`} iconName="check" color="text-accent-success" bgColor="bg-accent-success/10" />
        <AnimatedStatCard index={1} label="Completion" value={percent(completed)} suffix="%" iconName="target" color="text-primary" bgColor="bg-primary/10" />
        <AnimatedStatCard index={2} label="Streak" value={streak} suffix={streak === 1 ? ' day' : ' days'} iconName="flame" color="text-accent-warning" bgColor="bg-accent-warning/10" />
        <AnimatedStatCard index={3} label="Focus" value={focusMinutes} suffix=" min" iconName="timer" color="text-accent-purple" bgColor="bg-accent-purple/10" />
      </div>

      <div>
        <h2 id="today-title" className="text-2xl font-bold">Today&apos;s habits</h2>
        <p className="mt-1 max-w-2xl text-foreground/70">
          Tick a yes-or-no habit, or count up to a number. Set each one for every day, weekdays, weekends, or the days
          you choose.
        </p>
      </div>

      <div className="rounded-2xl border border-border bg-card p-4">
        <div className="mb-2 flex items-center justify-between gap-4 text-sm font-medium">
          <span className="flex items-center gap-2">
            <TrendingUp size={16} className="text-foreground-muted" aria-hidden />
            <span aria-live="polite">
              {left === 0 ? 'Perfect day. Your streak just grew.' : `${left} left for a perfect day`}
            </span>
          </span>
          <span className="text-primary">{percent(completed)}%</span>
        </div>
        <div className="h-2 overflow-hidden rounded-full bg-surface">
          <div className="h-full rounded-full bg-primary transition-[width] duration-500" style={{ width: `${percent(completed)}%` }} />
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        <HabitDemoCard name="Morning stretch" category="fitness" days="Every day" icon={Activity} color="#22c55e" done={stretch} onToggle={() => setStretch(!stretch)} />
        <HabitDemoCard name="Read ten pages" category="learning" days="Weekdays" icon={GraduationCap} color="#06b6d4" done={read} onToggle={() => setRead(!read)} />
        <HabitDemoCard
          name="Drink water"
          category="health"
          days="Every day"
          icon={Heart}
          color="#ef4444"
          done={waterDone}
          onToggle={() => setWater(waterDone ? 0 : WATER_TARGET)}
          count={{ value: water, target: WATER_TARGET, unit: 'glasses', onChange: setWater }}
        />
      </div>
    </section>
  )
}

/** Looks like the app's HabitCard, without the server calls. */
function HabitDemoCard({
  name, category, days, icon: Icon, color, done, onToggle, count,
}: {
  name: string
  category: string
  days: string
  icon: LucideIcon
  color: string
  done: boolean
  onToggle: () => void
  count?: { value: number; target: number; unit: string; onChange: (value: number) => void }
}) {
  const bar = done ? 'var(--accent-success)' : color
  const stepClass = 'rounded-lg border border-border bg-surface p-2 transition-all hover:border-primary disabled:opacity-40'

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
            onClick={onToggle}
            className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-card ${done ? 'border-accent-success bg-accent-success text-white' : 'border-foreground/25 hover:border-primary'}`}
          >
            {done && <CheckCircle2 size={14} aria-hidden />}
          </button>
          <div>
            <h3 className={`font-medium leading-tight ${done ? 'text-foreground/60 line-through' : ''}`}>{name}</h3>
            <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs">
              <span className="flex items-center gap-1 rounded-md px-2 py-0.5 font-medium" style={{ backgroundColor: `${color}20` }}>
                <Icon size={11} style={{ color }} aria-hidden />
                {category}
              </span>
              <span className="text-foreground/65">{days}</span>
            </div>
          </div>
        </div>

        {count && (
          <div className="mb-4">
            <div className="mb-2 flex items-center justify-between text-xs">
              <span className="text-foreground/65">Progress</span>
              <span className="font-medium">{count.value}/{count.target} {count.unit}</span>
            </div>
            <div className="h-1.5 overflow-hidden rounded-full bg-surface">
              <div className="h-full rounded-full transition-all duration-300" style={{ width: `${(count.value / count.target) * 100}%`, backgroundColor: bar }} />
            </div>
          </div>
        )}

        <div className="mt-auto flex justify-end">
          {count ? (
            <div className="flex items-center gap-1">
              <button type="button" aria-label="One glass less" disabled={count.value === 0} onClick={() => count.onChange(count.value - 1)} className={stepClass}>
                <Minus size={14} />
              </button>
              <output aria-live="polite" className="min-w-8 text-center text-sm font-medium">{count.value}</output>
              <button type="button" aria-label="One glass more" disabled={count.value >= count.target} onClick={() => count.onChange(count.value + 1)} className={stepClass}>
                <Plus size={14} />
              </button>
            </div>
          ) : (
            // The round checkbox above is the accessible control for this habit.
            <button
              type="button"
              tabIndex={-1}
              aria-hidden
              onClick={onToggle}
              className={`flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium transition-all ${done ? 'bg-accent-success/10 text-accent-success' : 'bg-primary text-white hover:opacity-90'}`}
            >
              {done ? <><RotateCcw size={14} />Undo</> : <><CheckCircle2 size={14} />Complete</>}
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
