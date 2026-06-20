'use client'

import { useState } from 'react'
import { motion } from 'framer-motion'
import {
  CheckCircle2,
  Flame,
  Target,
  BarChart3,
  CalendarCheck,
  BellRing,
} from 'lucide-react'
import { SectionHeading, containerVariants, itemVariants, handleSpotlight } from './primitives'
import { cn } from '@/lib/utils/cn'

type Feature = {
  title: string
  description: string
  icon: React.ElementType
  className: string
  visual: React.ReactNode
}

const features: Feature[] = [
  {
    title: 'Habit Tracking',
    description: 'Track unlimited habits with flexible schedules and daily check-ins.',
    icon: CheckCircle2,
    className: 'lg:col-span-2',
    visual: <HabitTrackVisual />,
  },
  {
    title: 'Streak Management',
    description: 'Stay motivated without anxiety. Rest days, no lost momentum.',
    icon: Flame,
    className: '',
    visual: <StreakVisual />,
  },
  {
    title: 'Goal Setting',
    description: 'Turn ambitions into milestones with visual progress.',
    icon: Target,
    className: '',
    visual: <GoalVisual />,
  },
  {
    title: 'Analytics Dashboard',
    description: 'Charts and weekly reports reveal the trends behind your progress.',
    icon: BarChart3,
    className: 'lg:col-span-2',
    visual: <AnalyticsVisual />,
  },
  {
    title: 'Daily Progress',
    description: 'Your day at a glance with a live completion ring.',
    icon: CalendarCheck,
    className: '',
    visual: <ProgressVisual />,
  },
  {
    title: 'Smart Reminders',
    description: 'Gentle, well-timed nudges that adapt to your routine—never spammy.',
    icon: BellRing,
    className: 'lg:col-span-2',
    visual: <ReminderVisual />,
  },
]

export function FeaturesSection() {
  return (
    <section id="features" className="relative px-4 py-16 sm:py-20">
      <div className="mx-auto max-w-6xl">
        <SectionHeading
          eyebrow="Everything you need"
          title="One app for your entire routine"
          description="Habit tracking, goals, analytics, and reminders—together in one distraction-free workspace."
        />

        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: '-60px' }}
          variants={containerVariants}
          className="mt-10 grid grid-cols-1 gap-3 lg:grid-cols-3"
        >
          {features.map((f) => (
            <motion.article
              key={f.title}
              variants={itemVariants}
              onMouseMove={handleSpotlight}
              className={cn(
                'group relative flex flex-col overflow-hidden rounded-2xl border border-border bg-card p-5 transition-colors hover:border-border-hover',
                f.className
              )}
            >
              {/* mouse-following blue glow */}
              <div
                aria-hidden
                className="spotlight-layer pointer-events-none absolute inset-0 rounded-2xl opacity-0 transition-opacity duration-300 group-hover:opacity-100"
              />

              <div className="relative z-10 flex items-center gap-2.5">
                <span className="grid size-9 place-items-center rounded-lg border border-border bg-surface text-brand transition-colors group-hover:border-brand/30">
                  <f.icon className="size-4" />
                </span>
                <h3 className="text-base font-semibold text-foreground">{f.title}</h3>
              </div>
              <p className="relative z-10 mt-2 max-w-md text-sm leading-relaxed text-foreground-muted">
                {f.description}
              </p>
              <div className="relative z-10 mt-4 flex-1">{f.visual}</div>
            </motion.article>
          ))}
        </motion.div>
      </div>
    </section>
  )
}

/* ---------- lightweight, interactive visuals ---------- */

function HabitTrackVisual() {
  const rows = [
    { label: 'Read', cells: [1, 1, 1, 0, 1, 1, 1] },
    { label: 'Workout', cells: [1, 1, 1, 1, 1, 0, 1] },
    { label: 'Water', cells: [1, 0, 1, 1, 1, 1, 1] },
  ]
  const dayShort = ['M', 'T', 'W', 'T', 'F', 'S', 'S']
  const dayFull = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
  const [hover, setHover] = useState<{ r: number; c: number } | null>(null)
  const cols = 'grid grid-cols-[3.25rem_repeat(7,minmax(0,1fr))] gap-1.5'

  return (
    <div className="rounded-xl border border-border bg-surface p-3">
      {/* readout strip — shows details on hover, never overlaps the grid */}
      <div className="mb-2 flex h-5 items-center justify-between">
        <span className="text-[11px] font-medium text-foreground-muted">This week</span>
        {hover ? (
          <span className="inline-flex items-center gap-1.5 rounded-md border border-border bg-card px-2 py-0.5 text-[10px]">
            <span className="font-semibold text-foreground">{rows[hover.r].label}</span>
            <span className="text-foreground-muted">{dayFull[hover.c]}</span>
            <span className={cn('font-semibold', rows[hover.r].cells[hover.c] ? 'text-accent-success' : 'text-foreground-muted')}>
              {rows[hover.r].cells[hover.c] ? '✓ Done' : '— Missed'}
            </span>
          </span>
        ) : (
          <span className="flex items-center gap-2.5 text-[10px] text-foreground-muted">
            <span className="flex items-center gap-1">
              <span className="size-2 rounded-[3px] bg-primary" /> done
            </span>
            <span className="flex items-center gap-1">
              <span className="size-2 rounded-[3px] bg-foreground/15" /> missed
            </span>
          </span>
        )}
      </div>

      {/* day-of-week header */}
      <div className={cols}>
        <span />
        {dayShort.map((d, i) => (
          <span key={i} className="text-center text-[9px] font-medium uppercase text-foreground-muted/70">
            {d}
          </span>
        ))}
      </div>

      {/* habit rows */}
      <div className="mt-1.5 space-y-1.5">
        {rows.map((row, r) => (
          <div key={row.label} className={cn(cols, 'items-center')}>
            <span className="truncate text-[11px] text-foreground-muted">{row.label}</span>
            {row.cells.map((on, c) => {
              const isActive = hover?.r === r && hover?.c === c
              const dim = hover && !isActive
              return (
                <motion.button
                  key={c}
                  type="button"
                  aria-label={`${row.label} ${dayFull[c]}: ${on ? 'done' : 'missed'}`}
                  onMouseEnter={() => setHover({ r, c })}
                  onMouseLeave={() => setHover(null)}
                  initial={{ opacity: 0, scale: 0.7 }}
                  whileInView={{ opacity: 1, scale: 1 }}
                  viewport={{ once: true }}
                  transition={{ delay: (r * 7 + c) * 0.012 }}
                  className={cn(
                    'h-5 rounded-[5px] transition-all duration-150',
                    on ? 'bg-primary' : 'bg-foreground/10',
                    isActive && 'ring-2 ring-primary/60 scale-110',
                    dim && 'opacity-50'
                  )}
                />
              )
            })}
          </div>
        ))}
      </div>
    </div>
  )
}

function StreakVisual() {
  return (
    <div className="flex h-full flex-col items-center justify-center rounded-xl border border-border bg-surface p-5">
      <div className="relative">
        <Flame className="size-10 text-accent-warning" />
        <span className="absolute -right-2 -top-2 grid size-5 place-items-center rounded-full bg-accent-warning text-[10px] font-bold text-white">
          42
        </span>
      </div>
      <p className="mt-2 text-sm font-medium text-foreground">42-day streak</p>
      <p className="text-[11px] text-foreground-muted">2 rest days, 0 broken</p>
    </div>
  )
}

function GoalVisual() {
  const goals = [
    { label: 'Run a 10K', pct: 80 },
    { label: 'Read 24 books', pct: 55 },
  ]
  return (
    <div className="space-y-3 rounded-xl border border-border bg-surface p-3">
      {goals.map((g) => (
        <div key={g.label} className="group/goal">
          <div className="mb-1 flex justify-between text-xs">
            <span className="text-foreground">{g.label}</span>
            <span className="font-medium text-primary opacity-0 transition-opacity group-hover/goal:opacity-100">
              {g.pct}%
            </span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-foreground/10">
            <motion.div
              initial={{ width: 0 }}
              whileInView={{ width: `${g.pct}%` }}
              viewport={{ once: true }}
              transition={{ duration: 1, ease: 'easeOut' }}
              className="h-full rounded-full bg-primary"
            />
          </div>
        </div>
      ))}
    </div>
  )
}

function AnalyticsVisual() {
  const bars = [40, 65, 50, 80, 70, 95, 60, 85]
  const days = ['M', 'T', 'W', 'T', 'F', 'S', 'S', 'M']
  const [hover, setHover] = useState<number | null>(null)

  return (
    <div className="relative rounded-xl border border-border bg-surface p-3">
      <div className="flex h-24 items-end justify-between gap-1.5">
        {bars.map((h, i) => (
          <div
            key={i}
            className="relative flex h-full flex-1 items-end"
            onMouseEnter={() => setHover(i)}
            onMouseLeave={() => setHover(null)}
          >
            <motion.div
              initial={{ height: 0 }}
              whileInView={{ height: `${h}%` }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.05, duration: 0.5, ease: 'easeOut' }}
              className={cn(
                'w-full rounded-t-md transition-colors',
                hover === i ? 'bg-primary' : 'bg-primary/70'
              )}
            />
          </div>
        ))}
      </div>
      {hover !== null && (
        <div
          className="pointer-events-none absolute -top-1 z-10 -translate-x-1/2 whitespace-nowrap rounded-md border border-border bg-card px-2 py-1 text-[10px] shadow-lg"
          style={{ left: `${((hover + 0.5) / bars.length) * 100}%` }}
        >
          <span className="font-semibold text-primary">{bars[hover]}%</span>
          <span className="text-foreground-muted"> · {days[hover]}</span>
        </div>
      )}
    </div>
  )
}

function ProgressVisual() {
  return (
    <div className="flex h-full items-center justify-center rounded-xl border border-border bg-surface p-3">
      <div className="relative grid size-20 place-items-center">
        <svg className="size-20 -rotate-90">
          <circle cx="40" cy="40" r="34" fill="none" stroke="var(--border)" strokeWidth="7" />
          <motion.circle
            cx="40"
            cy="40"
            r="34"
            fill="none"
            stroke="var(--primary)"
            strokeWidth="7"
            strokeLinecap="round"
            strokeDasharray={2 * Math.PI * 34}
            initial={{ strokeDashoffset: 2 * Math.PI * 34 }}
            whileInView={{ strokeDashoffset: 2 * Math.PI * 34 * 0.25 }}
            viewport={{ once: true }}
            transition={{ duration: 1.1, ease: [0.22, 1, 0.36, 1] }}
          />
        </svg>
        <span className="absolute text-lg font-bold text-foreground">75%</span>
      </div>
    </div>
  )
}

function ReminderVisual() {
  return (
    <div className="flex h-full items-center gap-3 rounded-xl border border-border bg-surface p-3">
      <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-brand/15 text-brand">
        <BellRing className="size-4" />
      </span>
      <div className="min-w-0">
        <p className="truncate text-sm font-medium text-foreground">Time to meditate 🧘</p>
        <p className="text-[11px] text-foreground-muted">Your usual 7:00 AM session is ready</p>
      </div>
      <span className="ml-auto rounded-md bg-foreground/10 px-2 py-1 text-[10px] text-foreground-muted">now</span>
    </div>
  )
}
