'use client'

import Link from 'next/link'
import { motion } from 'framer-motion'
import {
  ArrowRight,
  Play,
  Sparkles,
  CheckCircle2,
  ShieldCheck,
  Zap,
  TrendingUp,
  Target,
  Trophy,
  Timer,
  Flame,
} from 'lucide-react'
import { cn } from '@/lib/utils/cn'
import { ProgressRing } from './primitives'
import { useDemoData, type DemoData } from './use-demo-data'

export function HeroSection() {
  const data = useDemoData()

  return (
    <section className="relative isolate overflow-hidden px-4 pt-14 pb-10 sm:pt-20 md:pt-24">
      {/* ---- Background effects (static = no per-frame repaint) ---- */}
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute inset-0 bg-grid mask-radial-faded opacity-50" />
        <div className="absolute left-1/2 top-[-12%] h-[34rem] w-[34rem] -translate-x-1/2 rounded-full bg-[radial-gradient(circle,rgba(139,92,246,0.18),transparent_60%)] blur-2xl" />
        <div className="absolute right-[8%] top-[24%] h-[20rem] w-[20rem] rounded-full bg-[radial-gradient(circle,rgba(217,70,239,0.12),transparent_60%)] blur-2xl" />
      </div>

      <div className="mx-auto flex max-w-5xl flex-col items-center text-center">
        {/* Announcement pill */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <Link
            href="/features"
            className="group inline-flex items-center gap-2 rounded-full border border-border bg-card/70 py-1.5 pl-1.5 pr-4 text-sm backdrop-blur transition-colors hover:border-border-hover"
          >
            <span className="inline-flex items-center gap-1 rounded-full bg-gradient-brand px-2.5 py-0.5 text-xs font-semibold text-white">
              <Sparkles className="size-3" /> New
            </span>
            <span className="text-foreground-muted">Introducing the Consistency Score™</span>
            <ArrowRight className="size-3.5 text-foreground-muted transition-transform group-hover:translate-x-0.5" />
          </Link>
        </motion.div>

        {/* Headline */}
        <motion.h1
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, delay: 0.08 }}
          className="mt-7 text-balance text-4xl font-bold tracking-tight text-foreground sm:text-6xl md:text-7xl"
        >
          Build habits that
          <br className="hidden sm:block" />{' '}
          <span className="text-gradient-brand">actually stick</span>
        </motion.h1>

        {/* Subhead */}
        <motion.p
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, delay: 0.16 }}
          className="mt-6 max-w-2xl text-pretty text-lg leading-relaxed text-foreground-muted"
        >
          Track habits, set goals, journal, and focus—all in one beautifully simple app.
          No streak anxiety, just measurable progress with your{' '}
          <span className="font-medium text-foreground">Consistency Score™</span>.
        </motion.p>

        {/* CTAs */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, delay: 0.24 }}
          className="mt-9 flex flex-col items-center gap-3 sm:flex-row"
        >
          <Link
            href="/signup"
            className="group relative inline-flex h-12 items-center justify-center gap-2 overflow-hidden rounded-xl bg-gradient-brand px-7 text-sm font-semibold text-white shadow-lg shadow-brand/25 transition-transform hover:-translate-y-0.5"
          >
            <span className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/25 to-transparent transition-transform duration-700 group-hover:translate-x-full" />
            Start Free
            <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
          </Link>
          <Link
            href="#product"
            className="inline-flex h-12 items-center justify-center gap-2 rounded-xl border border-border bg-card/60 px-6 text-sm font-semibold text-foreground backdrop-blur transition-colors hover:border-border-hover hover:bg-card"
          >
            <span className="grid size-6 place-items-center rounded-full bg-foreground/10">
              <Play className="size-3 fill-current" />
            </span>
            Watch Demo
          </Link>
        </motion.div>

        {/* Trust indicators */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.6, delay: 0.34 }}
          className="mt-8 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-sm text-foreground-muted"
        >
          <span className="inline-flex items-center gap-2">
            <CheckCircle2 className="size-4 text-accent-success" /> Free forever plan
          </span>
          <span className="inline-flex items-center gap-2">
            <ShieldCheck className="size-4 text-accent-success" /> Privacy first
          </span>
          <span className="inline-flex items-center gap-2">
            <Zap className="size-4 text-accent-success" /> No credit card
          </span>
        </motion.div>
      </div>

      {/* ---- Dashboard mockup ---- */}
      <motion.div
        id="product-preview"
        initial={{ opacity: 0, y: 48 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8, delay: 0.4, ease: [0.22, 1, 0.36, 1] }}
        className="relative mx-auto mt-16 max-w-5xl"
      >
        {/* glow behind mockup */}
        <div
          aria-hidden
          className="absolute -inset-x-10 -top-10 bottom-0 -z-10 rounded-[2rem] bg-[radial-gradient(ellipse_at_top,rgba(139,92,246,0.18),transparent_60%)] blur-2xl"
        />
        <div className="rounded-2xl border border-border bg-card p-3 shadow-2xl sm:p-4">
          <DashboardMockup data={data} />
        </div>
        {/* fade into page */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 -bottom-2 h-28 bg-gradient-to-t from-background to-transparent"
        />
      </motion.div>
    </section>
  )
}

/* ----------------------------------------------------------------- */

function DashboardMockup({ data }: { data: DemoData }) {
  return (
    <div className="overflow-hidden rounded-xl border border-border bg-surface">
      {/* top bar */}
      <div className="flex items-center justify-between border-b border-border px-4 py-3">
        <div className="flex items-center gap-2">
          <span className="size-2.5 rounded-full bg-accent-error/70" />
          <span className="size-2.5 rounded-full bg-accent-warning/70" />
          <span className="size-2.5 rounded-full bg-accent-success/70" />
          <span className="ml-3 hidden text-xs text-foreground-muted sm:inline">app.dailyhabitos.online/dashboard</span>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-md border border-border bg-card px-2 py-1 text-xs text-foreground-muted">
          <Flame className="size-3.5 text-accent-warning" /> Day {data.streak}
        </span>
      </div>

      <div className="grid gap-3 p-3 sm:p-4 lg:grid-cols-3">
        {/* left: stats + habits */}
        <div className="space-y-3 lg:col-span-2">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <MiniStat icon={Target} label="Today" value={`${data.todayPct}%`} tone="brand" />
            <MiniStat icon={TrendingUp} label="Week" value={`${data.weekPct}%`} tone="success" />
            <MiniStat icon={Zap} label="XP" value={data.xp.toLocaleString()} tone="violet" />
            <MiniStat icon={Trophy} label="Level" value={`${data.level}`} tone="warning" />
          </div>

          <div className="rounded-xl border border-border bg-card p-4">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-foreground">Today&apos;s Habits</h3>
              <span className="text-xs text-foreground-muted">
                {data.habitsDone} of {data.habitsTotal} done
              </span>
            </div>
            <div className="space-y-1.5">
              {data.habits.map((h) => (
                <HabitRow key={h.name} name={h.name} time={h.time} done={h.done} xp={h.xp} />
              ))}
            </div>
          </div>
        </div>

        {/* right: score + week */}
        <div className="space-y-3">
          <div className="flex flex-col items-center rounded-xl border border-border bg-card p-4">
            <span className="mb-2 text-xs font-medium text-foreground-muted">Consistency Score</span>
            <ProgressRing value={data.score} size={120} label={`${data.score}`} sublabel="this week" />
            <span className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-accent-success">
              <TrendingUp className="size-3.5" /> +{Math.max(2, Math.round(data.score / 8))}% vs last week
            </span>
          </div>

          <div className="rounded-xl border border-border bg-card p-4">
            <div className="mb-3 flex items-center gap-2">
              <Timer className="size-4 text-brand" />
              <h3 className="text-sm font-semibold text-foreground">Weekly Activity</h3>
            </div>
            <div className="flex h-16 items-end justify-between gap-1.5">
              {data.weeklyBars.map((h, i) => (
                <div key={i} className="flex flex-1 flex-col items-center gap-1.5">
                  <motion.div
                    initial={{ height: 0 }}
                    whileInView={{ height: `${h}%` }}
                    viewport={{ once: true }}
                    transition={{ delay: 0.4 + i * 0.05, duration: 0.45, ease: 'easeOut' }}
                    className={cn(
                      'w-full rounded-sm',
                      i < 5 ? 'bg-gradient-brand' : 'bg-foreground/15'
                    )}
                  />
                  <span className="text-[10px] text-foreground-muted">{'MTWTFSS'[i]}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

function MiniStat({
  icon: Icon,
  label,
  value,
  tone,
}: {
  icon: React.ElementType
  label: string
  value: string
  tone: 'brand' | 'success' | 'violet' | 'warning'
}) {
  const tones: Record<string, string> = {
    brand: 'text-brand',
    success: 'text-accent-success',
    violet: 'text-accent-purple',
    warning: 'text-accent-warning',
  }
  return (
    <div className="rounded-xl border border-border bg-card p-3">
      <div className="mb-1.5 flex items-center gap-1.5">
        <Icon className={cn('size-4', tones[tone])} />
        <span className="text-[11px] text-foreground-muted">{label}</span>
      </div>
      <p className={cn('text-xl font-bold', tones[tone])}>{value}</p>
    </div>
  )
}

function HabitRow({
  name,
  time,
  done,
  xp,
}: {
  name: string
  time: string
  done?: boolean
  xp: number
}) {
  return (
    <div
      className={cn(
        'flex items-center gap-3 rounded-lg px-2.5 py-2 transition-colors',
        done ? 'bg-foreground/[0.04]' : 'hover:bg-foreground/[0.04]'
      )}
    >
      <span
        className={cn(
          'grid size-7 place-items-center rounded-lg',
          done ? 'bg-accent-success/15' : 'border border-border'
        )}
      >
        {done ? (
          <CheckCircle2 className="size-4 text-accent-success" />
        ) : (
          <span className="size-3.5 rounded-full border-2 border-foreground/25" />
        )}
      </span>
      <div className="min-w-0 flex-1">
        <p className={cn('truncate text-sm font-medium', done ? 'text-foreground/50 line-through' : 'text-foreground')}>
          {name}
        </p>
        <p className="text-[11px] text-foreground-muted">{time}</p>
      </div>
      <span className={cn('text-xs font-medium', done ? 'text-accent-success' : 'text-foreground-muted')}>+{xp} XP</span>
    </div>
  )
}
