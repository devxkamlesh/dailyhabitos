'use client'

import { motion } from 'framer-motion'
import {
  CheckCircle2,
  Flame,
  Target,
  BarChart3,
  CalendarCheck,
  BellRing,
} from 'lucide-react'
import { SectionHeading, containerVariants, itemVariants } from './primitives'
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
    description: 'Track unlimited habits with flexible schedules. Check in daily and watch your routine take shape.',
    icon: CheckCircle2,
    className: 'lg:col-span-2',
    visual: <HabitTrackVisual />,
  },
  {
    title: 'Streak Management',
    description: 'Stay motivated without the anxiety. Pause days, set rest days, and never lose momentum.',
    icon: Flame,
    className: '',
    visual: <StreakVisual />,
  },
  {
    title: 'Goal Setting',
    description: 'Turn ambitions into milestones with SMART goals and visual progress.',
    icon: Target,
    className: '',
    visual: <GoalVisual />,
  },
  {
    title: 'Analytics Dashboard',
    description: 'Beautiful charts and weekly reports reveal the trends behind your progress.',
    icon: BarChart3,
    className: 'lg:col-span-2',
    visual: <AnalyticsVisual />,
  },
  {
    title: 'Daily Progress',
    description: 'See your day at a glance with a live completion ring and momentum meter.',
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
    <section id="features" className="relative px-4 py-24 sm:py-28">
      <div className="mx-auto max-w-6xl">
        <SectionHeading
          eyebrow="Everything you need"
          title="One app for your entire routine"
          description="Habitos brings habit tracking, goals, analytics, and reminders together in a single, distraction-free workspace."
        />

        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: '-60px' }}
          variants={containerVariants}
          className="mt-14 grid grid-cols-1 gap-4 lg:grid-cols-3"
        >
          {features.map((f) => (
            <motion.article
              key={f.title}
              variants={itemVariants}
              className={cn(
                'group relative flex flex-col overflow-hidden rounded-2xl border border-border bg-card p-6 transition-colors hover:border-border-hover',
                f.className
              )}
            >
              {/* hover glow */}
              <div className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100">
                <div className="absolute -inset-px rounded-2xl bg-[radial-gradient(400px_circle_at_var(--x,50%)_0%,var(--brand-soft),transparent_70%)]" />
              </div>

              <div className="relative z-10 flex items-center gap-3">
                <span className="grid size-10 place-items-center rounded-xl border border-border bg-surface text-brand transition-colors group-hover:border-brand/30">
                  <f.icon className="size-5" />
                </span>
                <h3 className="text-lg font-semibold text-foreground">{f.title}</h3>
              </div>
              <p className="relative z-10 mt-3 max-w-md text-sm leading-relaxed text-foreground-muted">
                {f.description}
              </p>
              <div className="relative z-10 mt-6 flex-1">{f.visual}</div>
            </motion.article>
          ))}
        </motion.div>
      </div>
    </section>
  )
}

/* ---------- lightweight visuals ---------- */

function HabitTrackVisual() {
  const rows = [
    [1, 1, 1, 0, 1, 1, 1],
    [1, 1, 1, 1, 1, 0, 1],
    [1, 0, 1, 1, 1, 1, 1],
  ]
  return (
    <div className="space-y-2 rounded-xl border border-border bg-surface p-4">
      {rows.map((row, r) => (
        <div key={r} className="flex items-center gap-2">
          <span className="w-16 truncate text-xs text-foreground-muted">
            {['Read', 'Workout', 'Water'][r]}
          </span>
          <div className="flex flex-1 gap-1.5">
            {row.map((on, c) => (
              <motion.span
                key={c}
                initial={{ scale: 0.6, opacity: 0 }}
                whileInView={{ scale: 1, opacity: 1 }}
                viewport={{ once: true }}
                transition={{ delay: (r * 7 + c) * 0.02 }}
                className={cn(
                  'h-6 flex-1 rounded-md',
                  on ? 'bg-gradient-brand' : 'bg-foreground/10'
                )}
              />
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}

function StreakVisual() {
  return (
    <div className="flex h-full flex-col items-center justify-center rounded-xl border border-border bg-surface p-6">
      <div className="relative">
        <Flame className="size-12 text-accent-warning" />
        <span className="absolute -right-2 -top-2 grid size-6 place-items-center rounded-full bg-accent-warning text-[11px] font-bold text-white">
          42
        </span>
      </div>
      <p className="mt-3 text-sm font-medium text-foreground">42-day streak</p>
      <p className="text-xs text-foreground-muted">2 rest days, 0 broken</p>
    </div>
  )
}

function GoalVisual() {
  return (
    <div className="space-y-3 rounded-xl border border-border bg-surface p-4">
      {[
        { label: 'Run a 10K', pct: 80 },
        { label: 'Read 24 books', pct: 55 },
      ].map((g) => (
        <div key={g.label}>
          <div className="mb-1 flex justify-between text-xs">
            <span className="text-foreground">{g.label}</span>
            <span className="text-foreground-muted">{g.pct}%</span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-foreground/10">
            <motion.div
              initial={{ width: 0 }}
              whileInView={{ width: `${g.pct}%` }}
              viewport={{ once: true }}
              transition={{ duration: 1, ease: 'easeOut' }}
              className="h-full rounded-full bg-gradient-brand"
            />
          </div>
        </div>
      ))}
    </div>
  )
}

function AnalyticsVisual() {
  const bars = [40, 65, 50, 80, 70, 95, 60, 85]
  return (
    <div className="rounded-xl border border-border bg-surface p-4">
      <div className="flex h-28 items-end justify-between gap-2">
        {bars.map((h, i) => (
          <motion.div
            key={i}
            initial={{ height: 0 }}
            whileInView={{ height: `${h}%` }}
            viewport={{ once: true }}
            transition={{ delay: i * 0.05, duration: 0.5, ease: 'easeOut' }}
            className="w-full rounded-t-md bg-gradient-to-t from-brand-from to-brand-to"
          />
        ))}
      </div>
    </div>
  )
}

function ProgressVisual() {
  return (
    <div className="flex h-full items-center justify-center rounded-xl border border-border bg-surface p-4">
      <div className="relative grid size-24 place-items-center">
        <svg className="size-24 -rotate-90">
          <circle cx="48" cy="48" r="40" fill="none" stroke="var(--border)" strokeWidth="8" />
          <motion.circle
            cx="48"
            cy="48"
            r="40"
            fill="none"
            stroke="url(#prog-grad)"
            strokeWidth="8"
            strokeLinecap="round"
            strokeDasharray={2 * Math.PI * 40}
            initial={{ strokeDashoffset: 2 * Math.PI * 40 }}
            whileInView={{ strokeDashoffset: 2 * Math.PI * 40 * 0.25 }}
            viewport={{ once: true }}
            transition={{ duration: 1.1, ease: [0.22, 1, 0.36, 1] }}
          />
          <defs>
            <linearGradient id="prog-grad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="var(--brand-from)" />
              <stop offset="100%" stopColor="var(--brand-to)" />
            </linearGradient>
          </defs>
        </svg>
        <span className="absolute text-xl font-bold text-foreground">75%</span>
      </div>
    </div>
  )
}

function ReminderVisual() {
  return (
    <div className="flex h-full items-center gap-3 rounded-xl border border-border bg-surface p-4">
      <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand/15 text-brand">
        <BellRing className="size-5" />
      </span>
      <div className="min-w-0">
        <p className="truncate text-sm font-medium text-foreground">Time to meditate 🧘</p>
        <p className="text-xs text-foreground-muted">Your usual 7:00 AM session is ready</p>
      </div>
      <span className="ml-auto rounded-md bg-foreground/10 px-2 py-1 text-[11px] text-foreground-muted">now</span>
    </div>
  )
}
