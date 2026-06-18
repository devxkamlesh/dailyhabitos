'use client'

import Link from 'next/link'
import { motion } from 'framer-motion'
import { cn } from '@/lib/utils/cn'
import {
  ArrowRight,
  Play,
  Sparkles,
  Star,
  CheckCircle2,
  Shield,
  CreditCard,
  TrendingUp,
  Target,
  Timer,
  Plus,
} from 'lucide-react'

const fadeUp = {
  hidden: { opacity: 0, y: 24, filter: 'blur(6px)' },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    filter: 'blur(0px)',
    transition: { duration: 0.6, delay: i * 0.08, ease: [0.22, 1, 0.36, 1] as const },
  }),
}

export function HeroSection() {
  return (
    <section className="relative overflow-hidden">
      {/* Background layers */}
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
        {/* Grid */}
        <div className="absolute inset-0 bg-[linear-gradient(to_right,rgba(120,120,140,0.06)_1px,transparent_1px),linear-gradient(to_bottom,rgba(120,120,140,0.06)_1px,transparent_1px)] bg-[size:64px_64px] [mask-image:radial-gradient(ellipse_70%_60%_at_50%_0%,#000_60%,transparent_100%)]" />
        {/* Primary glow */}
        <div className="absolute left-1/2 top-[-10%] h-[520px] w-[820px] -translate-x-1/2 rounded-full bg-[radial-gradient(ellipse_at_center,rgba(10,132,255,0.18),transparent_70%)] blur-2xl" />
        {/* Purple accent orb */}
        <motion.div
          className="absolute right-[8%] top-[18%] h-72 w-72 rounded-full bg-[radial-gradient(circle,rgba(191,90,242,0.16),transparent_70%)] blur-2xl"
          animate={{ y: [0, -20, 0], opacity: [0.6, 0.9, 0.6] }}
          transition={{ duration: 9, repeat: Infinity, ease: 'easeInOut' }}
        />
        {/* Cyan accent orb */}
        <motion.div
          className="absolute left-[6%] top-[34%] h-64 w-64 rounded-full bg-[radial-gradient(circle,rgba(100,210,255,0.14),transparent_70%)] blur-2xl"
          animate={{ y: [0, 24, 0], opacity: [0.5, 0.8, 0.5] }}
          transition={{ duration: 11, repeat: Infinity, ease: 'easeInOut' }}
        />
      </div>

      <div className="mx-auto max-w-6xl px-4 pt-16 pb-10 text-center md:pt-24">
        {/* Announcement pill */}
        <motion.div custom={0} variants={fadeUp} initial="hidden" animate="visible">
          <Link
            href="/features"
            className="group inline-flex items-center gap-2 rounded-full border border-border bg-card/60 px-4 py-1.5 text-sm backdrop-blur-md transition-colors hover:border-border-hover"
          >
            <span className="flex items-center gap-1.5 rounded-full bg-primary/15 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-primary">
              <Sparkles className="h-3 w-3" /> New
            </span>
            <span className="text-foreground-muted">Introducing the Consistency Score™</span>
            <ArrowRight className="h-3.5 w-3.5 text-foreground-muted transition-transform group-hover:translate-x-0.5" />
          </Link>
        </motion.div>

        {/* Headline */}
        <motion.h1
          custom={1}
          variants={fadeUp}
          initial="hidden"
          animate="visible"
          className="mx-auto mt-8 max-w-4xl text-4xl font-bold leading-[1.05] tracking-tight sm:text-5xl md:text-6xl lg:text-7xl"
        >
          <span className="text-foreground">Build habits that</span>{' '}
          <span className="bg-gradient-to-r from-primary via-accent-purple to-accent-cyan bg-clip-text text-transparent">
            actually stick
          </span>
        </motion.h1>

        {/* Subheadline */}
        <motion.p
          custom={2}
          variants={fadeUp}
          initial="hidden"
          animate="visible"
          className="mx-auto mt-6 max-w-2xl text-lg text-foreground-muted md:text-xl"
        >
          Track habits, set goals, journal, and focus — all in one calm, beautiful workspace.
          No streak anxiety. Just steady, measurable progress.
        </motion.p>

        {/* CTAs */}
        <motion.div
          custom={3}
          variants={fadeUp}
          initial="hidden"
          animate="visible"
          className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row"
        >
          <Link
            href="/signup"
            className="group inline-flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-7 py-3.5 font-semibold text-white shadow-lg shadow-primary/25 transition-all hover:bg-primary-hover hover:shadow-primary/40 sm:w-auto"
          >
            Start Free
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
          </Link>
          <Link
            href="#product-showcase"
            className="group inline-flex w-full items-center justify-center gap-2 rounded-xl border border-border bg-card/60 px-7 py-3.5 font-semibold text-foreground backdrop-blur-md transition-colors hover:border-border-hover hover:bg-card sm:w-auto"
          >
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary/15 text-primary">
              <Play className="h-3 w-3 fill-current" />
            </span>
            Watch Demo
          </Link>
        </motion.div>

        {/* Social proof line */}
        <motion.div
          custom={4}
          variants={fadeUp}
          initial="hidden"
          animate="visible"
          className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row sm:gap-5"
        >
          <div className="flex -space-x-2.5">
            {['from-primary to-accent-cyan', 'from-accent-purple to-accent-pink', 'from-accent-success to-accent-cyan', 'from-accent-warning to-accent-pink', 'from-accent-cyan to-primary'].map((g, i) => (
              <div
                key={i}
                className={cn('h-9 w-9 rounded-full border-2 border-background bg-gradient-to-br', g)}
              />
            ))}
          </div>
          <div className="text-left">
            <div className="flex items-center gap-1">
              {[...Array(5)].map((_, i) => (
                <Star key={i} className="h-3.5 w-3.5 fill-accent-warning text-accent-warning" />
              ))}
              <span className="ml-1 text-sm font-semibold text-foreground">4.9</span>
            </div>
            <p className="text-xs text-foreground-muted">Loved by 1,000+ habit builders</p>
          </div>
        </motion.div>

        {/* Trust indicators */}
        <motion.div
          custom={5}
          variants={fadeUp}
          initial="hidden"
          animate="visible"
          className="mt-7 flex flex-wrap items-center justify-center gap-x-6 gap-y-3 text-sm text-foreground-muted"
        >
          <span className="inline-flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-accent-success" /> Free forever plan</span>
          <span className="inline-flex items-center gap-2"><Shield className="h-4 w-4 text-accent-success" /> Privacy first</span>
          <span className="inline-flex items-center gap-2"><CreditCard className="h-4 w-4 text-accent-success" /> No credit card</span>
        </motion.div>
      </div>

      {/* Dashboard mockup */}
      <div className="mx-auto max-w-5xl px-4 pb-16">
        <motion.div
          initial={{ opacity: 0, y: 48, filter: 'blur(8px)' }}
          animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
          transition={{ duration: 0.9, delay: 0.4, ease: [0.22, 1, 0.36, 1] }}
          className="relative"
        >
          {/* Glow behind */}
          <div aria-hidden className="absolute inset-x-10 -top-6 -bottom-6 rounded-[2rem] bg-gradient-to-b from-primary/20 via-accent-purple/10 to-transparent blur-2xl" />
          <div className="relative overflow-hidden rounded-2xl border border-border bg-card/80 p-3 shadow-2xl backdrop-blur-xl md:p-5">
            <HeroDashboard />
          </div>
        </motion.div>
      </div>
    </section>
  )
}

function HeroDashboard() {
  return (
    <div className="rounded-xl border border-border bg-background/60 p-4 md:p-5">
      {/* Top bar */}
      <div className="mb-5 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-white">
            <Target className="h-4 w-4" />
          </div>
          <span className="text-sm font-semibold text-foreground">Habitos</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="hidden h-2.5 w-2.5 rounded-full bg-accent-error/60 sm:block" />
          <span className="hidden h-2.5 w-2.5 rounded-full bg-accent-warning/60 sm:block" />
          <span className="hidden h-2.5 w-2.5 rounded-full bg-accent-success/60 sm:block" />
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        {/* Habits list */}
        <div className="rounded-xl border border-border bg-card p-4 md:col-span-2">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-foreground">Today&apos;s Habits</h3>
            <span className="inline-flex items-center gap-1 text-xs text-primary"><Plus className="h-3.5 w-3.5" /> Add</span>
          </div>
          <div className="space-y-2">
            {[
              { name: 'Morning Meditation', time: '6:00 AM', done: true },
              { name: 'Read 30 minutes', time: '7:00 AM', done: true },
              { name: 'Workout', time: '8:00 AM', done: false },
              { name: 'Evening Journal', time: '9:00 PM', done: false },
            ].map((h, i) => (
              <motion.div
                key={h.name}
                initial={{ opacity: 0, x: -12 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.7 + i * 0.1 }}
                className="flex items-center gap-3 rounded-lg border border-border bg-surface px-3 py-2.5"
              >
                <span
                  className={cn(
                    'flex h-7 w-7 items-center justify-center rounded-md',
                    h.done ? 'bg-accent-success/20 text-accent-success' : 'bg-foreground/5 text-foreground-muted'
                  )}
                >
                  {h.done ? <CheckCircle2 className="h-4 w-4" /> : <span className="h-3.5 w-3.5 rounded-full border-2 border-foreground/25" />}
                </span>
                <div className="min-w-0 flex-1">
                  <p className={cn('truncate text-sm font-medium', h.done ? 'text-foreground/50 line-through' : 'text-foreground')}>{h.name}</p>
                  <p className="text-[11px] text-foreground-muted">{h.time}</p>
                </div>
              </motion.div>
            ))}
          </div>
        </div>

        {/* Side: score ring + week chart */}
        <div className="space-y-4">
          <div className="flex flex-col items-center rounded-xl border border-border bg-card p-4">
            <span className="mb-2 text-xs font-medium text-foreground-muted">Consistency Score™</span>
            <ProgressRing value={87} />
            <span className="mt-2 inline-flex items-center gap-1 text-xs text-accent-success">
              <TrendingUp className="h-3.5 w-3.5" /> +12% this week
            </span>
          </div>
          <div className="rounded-xl border border-border bg-card p-4">
            <div className="mb-3 flex items-center justify-between">
              <span className="text-xs font-medium text-foreground-muted">This Week</span>
              <Timer className="h-3.5 w-3.5 text-primary" />
            </div>
            <div className="flex h-14 items-end justify-between gap-1.5">
              {[70, 100, 55, 85, 75, 40, 60].map((h, i) => (
                <motion.div
                  key={i}
                  initial={{ height: 0 }}
                  animate={{ height: `${h}%` }}
                  transition={{ delay: 0.9 + i * 0.06, duration: 0.5, ease: 'easeOut' }}
                  className="w-full rounded-sm bg-gradient-to-t from-primary/40 to-primary"
                />
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

function ProgressRing({ value }: { value: number }) {
  const r = 34
  const c = 2 * Math.PI * r
  return (
    <div className="relative h-24 w-24">
      <svg viewBox="0 0 80 80" className="h-full w-full -rotate-90">
        <circle cx="40" cy="40" r={r} fill="none" stroke="var(--border-hover)" strokeWidth="7" />
        <motion.circle
          cx="40"
          cy="40"
          r={r}
          fill="none"
          stroke="var(--primary)"
          strokeWidth="7"
          strokeLinecap="round"
          strokeDasharray={c}
          initial={{ strokeDashoffset: c }}
          animate={{ strokeDashoffset: c - (value / 100) * c }}
          transition={{ delay: 0.8, duration: 1.1, ease: 'easeOut' }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-2xl font-bold text-foreground">{value}</span>
        <span className="-mt-1 text-[10px] text-foreground-muted">score</span>
      </div>
    </div>
  )
}
