'use client'

import Link from 'next/link'
import { BrainCircuit, CalendarClock, Play, Target, Timer } from 'lucide-react'
import { useInterviewPrepOverview } from '@/lib/hooks/use-interview-prep'
import type { InterviewPrepOverview } from '@/types/interview-prep'
import { InterviewPrepPageSkeleton } from './InterviewPrepPageSkeleton'
import { InterviewPrepRoadmap, type RoadmapSummaryItem } from './InterviewPrepRoadmap'

type Overview = InterviewPrepOverview & { roadmap: RoadmapSummaryItem[] }

/**
 * Interview prep dashboard.
 *
 * Leads with what to do next rather than a wall of numbers: if anything is due,
 * that is the only call to action; otherwise it points at the weakest module.
 */
export function InterviewPrepPageClient({ initialData }: { initialData?: Overview }) {
  const { data, loading, error } = useInterviewPrepOverview(initialData)

  if (loading && !data) return <InterviewPrepPageSkeleton />

  if (error && !data) {
    return (
      <div className="rounded-2xl border border-accent-error/30 bg-accent-error/5 p-6 text-center">
        <p className="text-sm font-medium text-foreground">Could not load your roadmap</p>
        <p className="mt-1 text-xs text-foreground-muted">{error}</p>
      </div>
    )
  }

  if (!data) return <InterviewPrepPageSkeleton />

  const weakest = [...data.modules]
    .filter((mod) => mod.readiness < 100)
    .sort((a, b) => a.readiness - b.readiness)[0]

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">My Roadmap</h1>
        <p className="mt-1 max-w-2xl text-sm text-foreground-muted">
          {data.topic_count} topics across {data.modules.length} modules, scheduled by spaced
          repetition. Readiness is weighted by confidence, not by topics ticked off.
        </p>
      </header>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          icon={Target}
          label="Readiness"
          value={`${data.readiness}%`}
          hint={`${data.started} of ${data.topic_count} started`}
          tone="primary"
        />
        <StatCard
          icon={CalendarClock}
          label="Due now"
          value={String(data.due_now)}
          hint={data.due_this_week > 0 ? `${data.due_this_week} more this week` : 'nothing queued after this'}
          tone={data.due_now > 0 ? 'warning' : 'muted'}
        />
        <StatCard
          icon={BrainCircuit}
          label="Reviews"
          value={String(data.total_reviews)}
          hint={`${data.never_seen} topics never seen`}
          tone="muted"
        />
        <StatCard
          icon={Timer}
          label="Mastered"
          value={String(data.counts.mastered)}
          hint={`${data.counts.confident} confident, ${data.counts.learning} learning`}
          tone="success"
        />
      </div>

      {/* Single next action, so the page answers "what do I do now". */}
      <div className="rounded-2xl border border-border bg-card p-5">
        {data.due_now > 0 ? (
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-sm font-medium text-foreground">
                {data.due_now} {data.due_now === 1 ? 'card is' : 'cards are'} due
              </p>
              <p className="mt-0.5 text-xs text-foreground-muted">
                Clear the queue before starting anything new. Overdue cards are what break a schedule.
              </p>
            </div>
            <div className="flex gap-2">
              <Link
                href="/my-roadmap/review"
                className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2 text-sm font-medium text-white transition-opacity hover:opacity-90"
              >
                <Play className="h-4 w-4" />
                Start review
              </Link>
              <Link
                href="/my-roadmap/mock"
                className="inline-flex items-center gap-2 rounded-xl border border-border px-4 py-2 text-sm font-medium text-foreground-muted transition-colors hover:text-foreground"
              >
                Mock round
              </Link>
            </div>
          </div>
        ) : weakest ? (
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-sm font-medium text-foreground">Nothing due right now</p>
              <p className="mt-0.5 text-xs text-foreground-muted">
                Your weakest module is {weakest.title} at {weakest.readiness}%.
              </p>
            </div>
            <div className="flex gap-2">
              <Link
                href={`/my-roadmap/${weakest.module_slug}`}
                className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2 text-sm font-medium text-white transition-opacity hover:opacity-90"
              >
                Open {weakest.title}
              </Link>
              <Link
                href="/my-roadmap/mock"
                className="inline-flex items-center gap-2 rounded-xl border border-border px-4 py-2 text-sm font-medium text-foreground-muted transition-colors hover:text-foreground"
              >
                Mock round
              </Link>
            </div>
          </div>
        ) : (
          <p className="text-sm text-foreground-muted">
            Every module is at 100%. Run a mock round to pressure-test it.
          </p>
        )}
      </div>

      <InterviewPrepRoadmap modules={data.modules} roadmap={data.roadmap} />
    </div>
  )
}

function StatCard({
  icon: Icon,
  label,
  value,
  hint,
  tone,
}: {
  icon: React.ComponentType<{ className?: string }>
  label: string
  value: string
  hint: string
  tone: 'primary' | 'warning' | 'success' | 'muted'
}) {
  const toneClass = {
    primary: 'text-primary',
    warning: 'text-accent-warning',
    success: 'text-accent-success',
    muted: 'text-foreground',
  }[tone]

  return (
    <div className="rounded-2xl border border-border bg-card p-5">
      <div className="flex items-center gap-2">
        <Icon className="h-4 w-4 text-foreground-muted" />
        <p className="text-xs uppercase tracking-wide text-foreground-muted">{label}</p>
      </div>
      <p className={`mt-2 text-2xl font-bold tabular-nums ${toneClass}`}>{value}</p>
      <p className="mt-1 text-xs text-foreground-muted">{hint}</p>
    </div>
  )
}

