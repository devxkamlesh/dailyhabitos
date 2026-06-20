'use client'

import { useState, useEffect, useMemo } from 'react'
import Link from 'next/link'
import { motion } from 'framer-motion'
import NumberFlow from '@number-flow/react'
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
      {/* ---- Background effects (subtle, single-accent, static) ---- */}
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute inset-0 bg-grid mask-radial-faded opacity-40" />
        <div className="absolute left-1/2 top-[-10%] h-[32rem] w-[32rem] -translate-x-1/2 rounded-full bg-[radial-gradient(circle,rgba(10,132,255,0.10),transparent_65%)] blur-2xl" />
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
          className="absolute -inset-x-10 -top-10 bottom-0 -z-10 rounded-[2rem] bg-[radial-gradient(ellipse_at_top,rgba(10,132,255,0.12),transparent_60%)] blur-2xl"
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
  // Local, interactive habit state (seeded from the demo data).
  const [habits, setHabits] = useState(data.habits)
  // Re-sync when the demo data refreshes after mount (random per page load).
  useEffect(() => {
    setHabits(data.habits)
  }, [data])

  const total = habits.length
  const doneCount = habits.filter((h) => h.done).length
  const todayPct = total ? Math.round((doneCount / total) * 100) : 0

  // Weekly "Habits" line: last point reflects the live "today" completion.
  const habitsSeries = useMemo(() => {
    const s = [...data.weeklyBars]
    s[s.length - 1] = todayPct
    return s
  }, [data.weeklyBars, todayPct])

  // A second "Focus" line, derived deterministically so it stays stable.
  const focusSeries = useMemo(
    () => data.weeklyBars.map((v, i) => clampPct(Math.round(v * 0.72 + (i % 2 ? 10 : -8)))),
    [data.weeklyBars]
  )

  // Live consistency score = average of the (interactive) habits line.
  const liveWeek = Math.round(habitsSeries.reduce((a, b) => a + b, 0) / habitsSeries.length)
  // Preserve the original score↔week relationship, but keep it live.
  const scoreOffset = data.score - data.weekPct
  const liveScore = clampPct(liveWeek + scoreOffset)
  // XP grows with the habits you check off today.
  const todayEarned = habits.reduce((s, h) => s + (h.done ? h.xp : 0), 0)
  const liveXp = data.xp + todayEarned
  // Level derived from XP (calibrated so it starts near the seeded level).
  const levelCost = Math.max(120, Math.round(data.xp / Math.max(1, data.level)))
  const liveLevel = Math.max(1, Math.floor(liveXp / levelCost))

  const toggle = (name: string) =>
    setHabits((hs) => hs.map((h) => (h.name === name ? { ...h, done: !h.done } : h)))

  return (
    <div className="overflow-hidden rounded-xl border border-border bg-surface">
      {/* top bar */}
      <div className="flex items-center justify-between border-b border-border px-4 py-3">
        <div className="flex items-center gap-2">
          <span className="size-2.5 rounded-full bg-accent-error/70" />
          <span className="size-2.5 rounded-full bg-accent-warning/70" />
          <span className="size-2.5 rounded-full bg-accent-success/70" />
          <span className="ml-3 hidden text-xs text-foreground-muted sm:inline">dailyhabitos.online/dashboard</span>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-md border border-border bg-card px-2 py-1 text-xs text-foreground-muted">
          <Flame className="size-3.5 text-accent-warning" /> Day {data.streak}
        </span>
      </div>

      <div className="grid gap-3 p-3 sm:p-4 lg:grid-cols-3">
        {/* left: stats + habits */}
        <div className="space-y-3 lg:col-span-2">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <MiniStat icon={Target} label="Today" value={todayPct} suffix="%" tone="brand" />
            <MiniStat icon={TrendingUp} label="Week" value={liveWeek} suffix="%" tone="success" />
            <MiniStat icon={Zap} label="XP" value={liveXp} tone="brand" />
            <MiniStat icon={Trophy} label="Level" value={liveLevel} tone="warning" />
          </div>

          <div className="rounded-xl border border-border bg-card p-4">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-foreground">Today&apos;s Habits</h3>
              <span className="text-xs text-foreground-muted">
                <span className="tabular-nums font-medium text-foreground">{doneCount}</span> of {total} done
              </span>
            </div>
            <div className="space-y-1.5">
              {habits.map((h) => (
                <HabitRow key={h.name} name={h.name} time={h.time} done={h.done} xp={h.xp} onToggle={() => toggle(h.name)} />
              ))}
            </div>
            <p className="mt-3 text-center text-[11px] text-foreground-muted/70">Tip: tap a habit to check it off</p>
          </div>
        </div>

        {/* right: score + trend */}
        <div className="space-y-3">
          <div className="flex flex-col items-center rounded-xl border border-border bg-card p-4">
            <span className="mb-2 text-xs font-medium text-foreground-muted">Consistency Score</span>
            <ProgressRing
              value={liveScore}
              size={120}
              label={
                <NumberFlow
                  value={liveScore}
                  transformTiming={{ duration: 600, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' }}
                  willChange
                />
              }
              sublabel="this week"
            />
            <span className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-accent-success">
              <TrendingUp className="size-3.5" /> updates as you check in
            </span>
          </div>

          <div className="rounded-xl border border-border bg-card p-4">
            <div className="mb-3 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Timer className="size-4 text-brand" />
                <h3 className="text-sm font-semibold text-foreground">Weekly Trend</h3>
              </div>
              <div className="flex items-center gap-3 text-[10px] text-foreground-muted">
                <span className="inline-flex items-center gap-1">
                  <span className="h-0.5 w-3 rounded bg-primary" /> Habits
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="h-0.5 w-3 rounded bg-foreground/40" /> Focus
                </span>
              </div>
            </div>
            <WeeklyTrend habits={habitsSeries} focus={focusSeries} />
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
  suffix,
  tone,
}: {
  icon: React.ElementType
  label: string
  value: number
  suffix?: string
  tone: 'brand' | 'success' | 'warning'
}) {
  const tones: Record<string, string> = {
    brand: 'text-brand',
    success: 'text-accent-success',
    warning: 'text-accent-warning',
  }
  return (
    <div className="rounded-xl border border-border bg-card p-3">
      <div className="mb-1.5 flex items-center gap-1.5">
        <Icon className={cn('size-4', tones[tone])} />
        <span className="text-[11px] text-foreground-muted">{label}</span>
      </div>
      <p className={cn('text-xl font-bold tabular-nums', tones[tone])}>
        <NumberFlow
          value={value}
          suffix={suffix}
          transformTiming={{ duration: 600, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' }}
          willChange
        />
      </p>
    </div>
  )
}

function HabitRow({
  name,
  time,
  done,
  xp,
  onToggle,
}: {
  name: string
  time: string
  done?: boolean
  xp: number
  onToggle: () => void
}) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-pressed={done}
      className={cn(
        'flex w-full items-center gap-3 rounded-lg px-2.5 py-2 text-left transition-colors',
        done ? 'bg-foreground/[0.04]' : 'hover:bg-foreground/[0.04]'
      )}
    >
      <span
        className={cn(
          'grid size-7 place-items-center rounded-lg transition-colors',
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
    </button>
  )
}

/* ----------------------------- Interactive multi-line chart ----------------------------- */

function clampPct(n: number) {
  return Math.max(0, Math.min(100, n))
}

function WeeklyTrend({ habits, focus }: { habits: number[]; focus: number[] }) {
  const [hover, setHover] = useState<number | null>(null)
  const days = ['M', 'T', 'W', 'T', 'F', 'S', 'S']

  const W = 260
  const H = 96
  const padX = 8
  const padTop = 12
  const padBottom = 18
  const n = habits.length

  const xAt = (i: number) => padX + (i / (n - 1)) * (W - padX * 2)
  const yAt = (v: number) => padTop + (1 - v / 100) * (H - padTop - padBottom)
  const toPath = (arr: number[]) =>
    arr.map((v, i) => `${i === 0 ? 'M' : 'L'} ${xAt(i).toFixed(1)} ${yAt(v).toFixed(1)}`).join(' ')

  const habitsPath = toPath(habits)
  const focusPath = toPath(focus)
  const colW = (W - padX * 2) / (n - 1)

  return (
    <div className="relative">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="w-full"
        onMouseLeave={() => setHover(null)}
      >
        {/* horizontal gridlines */}
        {[0, 50, 100].map((g) => (
          <line
            key={g}
            x1={padX}
            x2={W - padX}
            y1={yAt(g)}
            y2={yAt(g)}
            stroke="var(--border)"
            strokeWidth="0.5"
          />
        ))}

        {/* hover guide */}
        {hover !== null && (
          <line
            x1={xAt(hover)}
            x2={xAt(hover)}
            y1={padTop}
            y2={H - padBottom}
            stroke="var(--primary)"
            strokeOpacity="0.4"
            strokeWidth="0.75"
            strokeDasharray="2 2"
          />
        )}

        {/* Focus line (muted, dashed) */}
        <motion.path
          d={focusPath}
          initial={false}
          animate={{ d: focusPath }}
          transition={{ duration: 0.4, ease: 'easeOut' }}
          fill="none"
          stroke="var(--foreground-muted)"
          strokeOpacity="0.5"
          strokeWidth="1.5"
          strokeDasharray="3 3"
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
        />

        {/* Habits line (primary, solid) */}
        <motion.path
          d={habitsPath}
          initial={false}
          animate={{ d: habitsPath }}
          transition={{ duration: 0.4, ease: 'easeOut' }}
          fill="none"
          stroke="var(--primary)"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
        />

        {/* Habits dots */}
        {habits.map((v, i) => (
          <motion.circle
            key={i}
            cx={xAt(i)}
            initial={false}
            animate={{ cy: yAt(v) }}
            transition={{ duration: 0.4, ease: 'easeOut' }}
            r={hover === i || i === n - 1 ? 3 : 2}
            fill="var(--primary)"
            stroke="var(--card)"
            strokeWidth="1.5"
          />
        ))}

        {/* day labels */}
        {days.map((d, i) => (
          <text
            key={i}
            x={xAt(i)}
            y={H - 4}
            textAnchor="middle"
            fontSize="7"
            className="fill-[var(--foreground-muted)]"
            opacity={hover === i ? 1 : 0.7}
          >
            {d}
          </text>
        ))}

        {/* hover capture zones */}
        {habits.map((_, i) => (
          <rect
            key={i}
            x={xAt(i) - colW / 2}
            y={0}
            width={colW}
            height={H}
            fill="transparent"
            onMouseEnter={() => setHover(i)}
          />
        ))}
      </svg>

      {/* tooltip */}
      {hover !== null && (
        <div
          className="pointer-events-none absolute -top-1 z-10 -translate-x-1/2 whitespace-nowrap rounded-md border border-border bg-card px-2 py-1 text-[10px] shadow-lg"
          style={{ left: `${(xAt(hover) / W) * 100}%` }}
        >
          <span className="font-semibold text-primary">{habits[hover]}%</span>
          <span className="text-foreground-muted"> habits · </span>
          <span className="font-medium text-foreground-muted">{focus[hover]}%</span>
          <span className="text-foreground-muted"> focus</span>
        </div>
      )}
    </div>
  )
}
