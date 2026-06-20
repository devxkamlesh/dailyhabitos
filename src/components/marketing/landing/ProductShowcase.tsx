'use client'

import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { LayoutDashboard, LineChart, FileBarChart, TrendingUp, TrendingDown, Flame, Trophy } from 'lucide-react'
import { SectionHeading, ProgressRing, handleSpotlight } from './primitives'
import { useDemoData, type DemoData } from './use-demo-data'
import { cn } from '@/lib/utils/cn'

type TabId = 'dashboard' | 'analytics' | 'reports'

const tabs: { id: TabId; label: string; icon: React.ElementType }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'analytics', label: 'Analytics', icon: LineChart },
  { id: 'reports', label: 'Reports', icon: FileBarChart },
]

export function ProductShowcase() {
  const [active, setActive] = useState<TabId>('dashboard')
  const data = useDemoData()

  return (
    <section id="product" className="relative overflow-hidden px-4 py-24 scroll-mt-20 sm:py-28">
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 bg-dot mask-radial-faded opacity-40" />
      <div className="mx-auto max-w-6xl">
        <SectionHeading
          eyebrow="See it in action"
          title="Your progress, beautifully visualized"
          description="Switch between your live dashboard, deep analytics, and weekly reports—everything updates in real time."
        />

        {/* Tabs */}
        <div className="mt-10 flex justify-center">
          <div className="inline-flex gap-1 rounded-xl border border-border bg-card/60 p-1 backdrop-blur">
            {tabs.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setActive(t.id)}
                className={cn(
                  'relative inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-colors',
                  active === t.id ? 'text-white' : 'text-foreground-muted hover:text-foreground'
                )}
              >
                {active === t.id && (
                  <motion.span
                    layoutId="showcase-tab"
                    className="absolute inset-0 -z-10 rounded-lg bg-gradient-brand"
                    transition={{ type: 'spring', stiffness: 300, damping: 28 }}
                  />
                )}
                <t.icon className="size-4" />
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {/* Panel */}
        <div className="relative mx-auto mt-10 max-w-5xl">
          <div
            aria-hidden
            className="absolute -inset-x-8 -top-8 bottom-0 -z-10 rounded-[2rem] bg-[radial-gradient(ellipse_at_top,rgba(10,132,255,0.12),transparent_60%)] blur-2xl"
          />
          <div
            onMouseMove={handleSpotlight}
            className="group relative overflow-hidden rounded-2xl border border-border bg-card p-4 shadow-2xl sm:p-6"
          >
            {/* mouse-following blue glow */}
            <div
              aria-hidden
              className="spotlight-layer pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
            />
            <div className="relative">
              <AnimatePresence mode="wait">
                <motion.div
                  key={active}
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                >
                  {active === 'dashboard' && <DashboardPanel data={data} />}
                  {active === 'analytics' && <AnalyticsPanel data={data} />}
                  {active === 'reports' && <ReportsPanel data={data} />}
                </motion.div>
              </AnimatePresence>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

/* --------------------------- Dashboard --------------------------- */

function DashboardPanel({ data }: { data: DemoData }) {
  return (
    <div className="grid gap-4 md:grid-cols-3">
      <div className="flex flex-col items-center justify-center gap-2 rounded-xl border border-border bg-card p-6">
        <ProgressRing value={data.score} size={140} label={`${data.score}`} sublabel="Consistency" />
        <span className="inline-flex items-center gap-1 text-xs font-medium text-accent-success">
          <TrendingUp className="size-3.5" /> +{Math.max(2, Math.round(data.score / 8))}% this week
        </span>
      </div>
      <div className="md:col-span-2">
        <div className="grid grid-cols-3 gap-3">
          <RingStat value={data.todayPct} label="Today" />
          <RingStat value={data.habitsPct} label="Habits" />
          <RingStat value={data.goalsPct} label="Goals" />
        </div>
        <div className="mt-3 rounded-xl border border-border bg-card p-4">
          <div className="mb-3 flex items-center justify-between">
            <h4 className="text-sm font-semibold text-foreground">Momentum</h4>
            <span className="text-xs text-foreground-muted">Last 14 days</span>
          </div>
          <Sparkline points={data.sparkline} />
        </div>
      </div>
    </div>
  )
}

function RingStat({ value, label }: { value: number; label: string }) {
  return (
    <div className="flex flex-col items-center gap-2 rounded-xl border border-border bg-card p-4">
      <ProgressRing value={value} size={84} stroke={8} label={`${value}%`} />
      <span className="text-xs text-foreground-muted">{label}</span>
    </div>
  )
}

function Sparkline({ points }: { points: number[] }) {
  const [hover, setHover] = useState<number | null>(null)
  const max = 100
  const w = 100
  const h = 36
  const n = points.length
  const d = points
    .map((p, i) => `${(i / (n - 1)) * w},${h - (p / max) * h}`)
    .join(' ')

  return (
    <div className="relative" onMouseLeave={() => setHover(null)}>
      <svg viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" className="h-20 w-full">
        <defs>
          <linearGradient id="spark-grad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--brand-via)" stopOpacity="0.35" />
            <stop offset="100%" stopColor="var(--brand-via)" stopOpacity="0" />
          </linearGradient>
        </defs>
        <polygon points={`0,${h} ${d} ${w},${h}`} fill="url(#spark-grad)" />
        <motion.polyline
          points={d}
          fill="none"
          stroke="var(--brand-via)"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          initial={{ pathLength: 0 }}
          whileInView={{ pathLength: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 1.2, ease: 'easeOut' }}
          vectorEffect="non-scaling-stroke"
        />
      </svg>

      {/* hover dot + guide */}
      {hover !== null && (
        <>
          <span
            className="pointer-events-none absolute top-0 h-20 w-px bg-primary/30"
            style={{ left: `${(hover / (n - 1)) * 100}%` }}
          />
          <span
            className="pointer-events-none absolute size-2 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-card bg-primary"
            style={{ left: `${(hover / (n - 1)) * 100}%`, top: `${(1 - points[hover] / 100) * 100}%` }}
          />
          <div
            className="pointer-events-none absolute -top-1 z-10 -translate-x-1/2 whitespace-nowrap rounded-md border border-border bg-card px-2 py-1 text-[10px] shadow-lg"
            style={{ left: `${(hover / (n - 1)) * 100}%` }}
          >
            <span className="font-semibold text-primary">{points[hover]}%</span>
            <span className="text-foreground-muted"> · day {hover + 1}</span>
          </div>
        </>
      )}

      {/* hover capture zones */}
      <div className="absolute inset-0 flex">
        {points.map((_, i) => (
          <div key={i} className="h-full flex-1" onMouseEnter={() => setHover(i)} />
        ))}
      </div>
    </div>
  )
}

/* --------------------------- Analytics --------------------------- */

function AnalyticsPanel({ data }: { data: DemoData }) {
  const bars = data.analyticsBars
  const [hover, setHover] = useState<number | null>(null)
  return (
    <div className="grid gap-4 md:grid-cols-3">
      <div className="md:col-span-2 rounded-xl border border-border bg-card p-5">
        <div className="mb-4 flex items-center justify-between">
          <h4 className="text-sm font-semibold text-foreground">Completion by day</h4>
          <span className="text-xs text-foreground-muted">Hover for details</span>
        </div>
        <div className="relative">
          <div className="flex items-end justify-between gap-3">
            {bars.map((b, i) => (
              <div
                key={b.d}
                className="flex flex-1 cursor-default flex-col items-center gap-2"
                onMouseEnter={() => setHover(i)}
                onMouseLeave={() => setHover(null)}
              >
                <div className="flex h-40 w-full items-end">
                  <motion.div
                    initial={{ height: 0 }}
                    animate={{ height: `${b.v}%` }}
                    transition={{ delay: i * 0.05, duration: 0.5, ease: 'easeOut' }}
                    className={cn(
                      'w-full rounded-md transition-colors',
                      hover === i ? 'bg-primary' : 'bg-primary/75'
                    )}
                  />
                </div>
                <span className={cn('text-[11px] transition-colors', hover === i ? 'text-foreground' : 'text-foreground-muted')}>
                  {b.d}
                </span>
              </div>
            ))}
          </div>
          {hover !== null && (
            <div
              className="pointer-events-none absolute -top-2 z-10 -translate-x-1/2 whitespace-nowrap rounded-lg border border-border bg-card px-2.5 py-1.5 text-xs shadow-lg"
              style={{ left: `${((hover + 0.5) / bars.length) * 100}%` }}
            >
              <span className="font-semibold text-primary">{bars[hover].v}%</span>
              <span className="text-foreground-muted"> completed · {bars[hover].d}</span>
            </div>
          )}
        </div>
      </div>
      <div className="space-y-3">
        <KpiCard label="Best day" value={data.bestDay} trend="Top completion" up />
        <KpiCard label="Avg. completion" value={`${data.avgCompletion}%`} trend={`+${Math.max(3, Math.round(data.avgCompletion / 9))}% vs last week`} up />
        <KpiCard label="Focus time" value={data.focusWeekly} trend="This week" up />
      </div>
    </div>
  )
}

function KpiCard({ label, value, trend, up }: { label: string; value: string; trend: string; up?: boolean }) {
  return (
    <div className="rounded-xl border border-border bg-card p-4">
      <p className="text-xs text-foreground-muted">{label}</p>
      <p className="mt-1 text-xl font-bold text-foreground">{value}</p>
      <p className={cn('mt-1 inline-flex items-center gap-1 text-xs', up ? 'text-accent-success' : 'text-accent-error')}>
        {up ? <TrendingUp className="size-3.5" /> : <TrendingDown className="size-3.5" />}
        {trend}
      </p>
    </div>
  )
}

/* --------------------------- Reports --------------------------- */

function ReportsPanel({ data }: { data: DemoData }) {
  const [view, setView] = useState<'weekly' | 'monthly'>('weekly')
  const report = view === 'weekly' ? data.reports.weekly : data.reports.monthly

  return (
    <div>
      <div className="mb-4 flex items-center justify-between">
        <h4 className="text-sm font-semibold text-foreground">Progress report</h4>
        <div className="inline-flex rounded-lg border border-border bg-surface p-0.5 text-xs">
          {(['weekly', 'monthly'] as const).map((v) => (
            <button
              key={v}
              onClick={() => setView(v)}
              className={cn(
                'rounded-md px-3 py-1 font-medium capitalize transition-colors',
                view === v ? 'bg-card text-foreground shadow-sm' : 'text-foreground-muted hover:text-foreground'
              )}
            >
              {v}
            </button>
          ))}
        </div>
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={view}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.25 }}
          className="grid grid-cols-2 gap-3 md:grid-cols-4"
        >
          <ReportStat icon={Trophy} label="Avg. score" value={`${report.score}`} />
          <ReportStat icon={Flame} label="Check-ins" value={`${report.checkins}`} />
          <ReportStat icon={TrendingUp} label="Goals hit" value={report.goals} />
          <ReportStat icon={LineChart} label="Focus time" value={report.focus} />
        </motion.div>
      </AnimatePresence>

      <div className="mt-4 rounded-xl border border-border bg-card p-4">
        <p className="text-sm leading-relaxed text-foreground-muted">
          <span className="font-medium text-foreground">Nice work this {view === 'weekly' ? 'week' : 'month'}.</span>{' '}
          You stayed consistent on {view === 'weekly' ? '5 of 7 days' : '24 of 30 days'} and improved your
          Consistency Score. Keep the momentum going—small wins compound.
        </p>
      </div>
    </div>
  )
}

function ReportStat({ icon: Icon, label, value }: { icon: React.ElementType; label: string; value: string }) {
  return (
    <div className="rounded-xl border border-border bg-card p-4">
      <Icon className="mb-2 size-4 text-brand" />
      <p className="text-xl font-bold text-foreground">{value}</p>
      <p className="text-xs text-foreground-muted">{label}</p>
    </div>
  )
}
