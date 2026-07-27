'use client'

import Link from 'next/link'
import { Check, ChevronRight, Circle, Clock, Loader2 } from 'lucide-react'
import type { ModuleReadiness } from '@/types/interview-prep'

/** Shape the overview endpoint returns alongside per-module readiness. */
export interface RoadmapSummaryItem {
  slug: string
  title: string
  summary: string
  badge: string
  track: string
  order: number
  topic_count: number
  answered_count: number
  minutes: number
}

/**
 * Learning order, not alphabetical.
 *
 * Foundations first because everything else assumes them, practice last because a
 * mock round is only useful once there is something to test. Tracks not listed here
 * are appended in content order rather than dropped, so adding a track to the
 * content does not silently hide it.
 */
const TRACK_ORDER = ['foundation', 'frontend', 'backend', 'data', 'platform', 'cs', 'ai', 'practice']

const TRACK_LABEL: Record<string, string> = {
  foundation: 'Foundations',
  frontend: 'Frontend',
  backend: 'Backend',
  data: 'Data',
  platform: 'Platform & DevOps',
  cs: 'CS Fundamentals',
  ai: 'AI',
  practice: 'Practice',
}

type Stage = 'done' | 'active' | 'todo'

function stageOf(mod: ModuleReadiness): Stage {
  if (mod.readiness >= 100) return 'done'
  if (mod.started > 0) return 'active'
  return 'todo'
}

interface RoadmapNode {
  mod: ModuleReadiness
  summary: RoadmapSummaryItem
}

/**
 * The roadmap: every module as a node on an ordered path, grouped into tracks.
 *
 * Replaces a weakest-first grid. A grid answers "where am I weak"; a roadmap answers
 * "what order do I do this in", which is the question someone starting 22 modules
 * actually has. Weakest-first is still available on the dashboard above.
 */
export function InterviewPrepRoadmap({
  modules,
  roadmap,
}: {
  modules: ModuleReadiness[]
  roadmap: RoadmapSummaryItem[]
}) {
  const summaryBySlug = new Map(roadmap.map((item) => [item.slug, item]))

  // Group into tracks, keeping only modules the content actually describes.
  const byTrack = new Map<string, RoadmapNode[]>()
  for (const mod of modules) {
    const summary = summaryBySlug.get(mod.module_slug)
    if (!summary) continue

    const list = byTrack.get(summary.track) ?? []
    list.push({ mod, summary })
    byTrack.set(summary.track, list)
  }

  const tracks = [...byTrack.keys()].sort((a, b) => {
    const ia = TRACK_ORDER.indexOf(a)
    const ib = TRACK_ORDER.indexOf(b)
    // Unknown tracks sort last, in their existing relative order.
    return (ia === -1 ? Number.MAX_SAFE_INTEGER : ia) - (ib === -1 ? Number.MAX_SAFE_INTEGER : ib)
  })

  // Running number across the whole path, so "12 of 22" is meaningful.
  let position = 0

  return (
    <section aria-labelledby="roadmap-heading" className="space-y-8">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="roadmap-heading" className="text-sm font-semibold text-foreground">
          Roadmap
        </h2>
        <p className="text-xs text-foreground-muted">
          {modules.length} modules in suggested order
        </p>
      </div>

      {tracks.map((track) => {
        const nodes = byTrack.get(track)!.sort((a, b) => a.summary.order - b.summary.order)

        const trackTopics = nodes.reduce((sum, node) => sum + node.mod.topic_count, 0)
        const trackMinutes = nodes.reduce((sum, node) => sum + node.summary.minutes, 0)
        const trackDone = nodes.filter((node) => stageOf(node.mod) === 'done').length

        return (
          <div key={track} className="space-y-3">
            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <h3 className="text-[13px] font-semibold uppercase tracking-wide text-foreground-muted">
                {TRACK_LABEL[track] ?? track}
              </h3>
              <span className="text-[11px] tabular-nums text-foreground-muted">
                {trackDone}/{nodes.length} modules · {trackTopics} topics · {Math.round(trackMinutes / 60)}h
              </span>
            </div>

            <ol className="relative space-y-2">
              {/* The connecting spine. Decorative, so it is hidden from the
                  accessibility tree; the ordered list already conveys sequence. */}
              <span
                aria-hidden="true"
                className="absolute left-[19px] top-3 bottom-3 w-px bg-border"
              />

              {nodes.map((node) => {
                position += 1
                return (
                  <li key={node.mod.module_slug}>
                    <RoadmapRow node={node} position={position} />
                  </li>
                )
              })}
            </ol>
          </div>
        )
      })}
    </section>
  )
}

function RoadmapRow({ node, position }: { node: RoadmapNode; position: number }) {
  const { mod, summary } = node
  const stage = stageOf(mod)

  const marker = {
    done: 'border-accent-success bg-accent-success text-white',
    active: 'border-primary bg-primary/10 text-primary',
    todo: 'border-border bg-background text-foreground-muted',
  }[stage]

  return (
    <Link
      href={`/my-roadmap/${mod.module_slug}`}
      className="group relative flex gap-3 rounded-2xl border border-transparent p-2 transition-colors hover:border-border hover:bg-card"
    >
      {/* Marker sits above the spine, so the line appears to pass behind it. */}
      <span
        aria-hidden="true"
        className={`relative z-10 mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-full border-2 text-[11px] font-bold ${marker}`}
      >
        {stage === 'done' ? (
          <Check className="h-4 w-4" strokeWidth={3} />
        ) : stage === 'active' ? (
          <Loader2 className="h-4 w-4" />
        ) : (
          <Circle className="h-2 w-2 fill-current" />
        )}
      </span>

      <div className="min-w-0 flex-1 pb-1">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span className="text-[11px] font-medium tabular-nums text-foreground-muted">
            {String(position).padStart(2, '0')}
          </span>
          <h4 className="min-w-0 text-sm font-semibold text-foreground">{summary.title}</h4>
          <span className="rounded-md bg-surface px-1.5 py-0.5 text-[10px] font-bold text-foreground-muted">
            {summary.badge}
          </span>
          {mod.due_count > 0 && (
            <span className="rounded-md bg-accent-warning/15 px-1.5 py-0.5 text-[10px] font-semibold tabular-nums text-accent-warning">
              {mod.due_count} due
            </span>
          )}
          <ChevronRight className="ml-auto h-4 w-4 shrink-0 text-foreground-muted opacity-0 transition-opacity group-hover:opacity-100" />
        </div>

        <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-foreground-muted">
          {summary.summary}
        </p>

        <div className="mt-2 flex items-center gap-3">
          <div
            className="h-1.5 min-w-0 flex-1 overflow-hidden rounded-full bg-surface"
            role="progressbar"
            aria-label={`${summary.title} readiness`}
            aria-valuenow={mod.readiness}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <div
              className={`h-full rounded-full transition-[width] ${
                stage === 'done' ? 'bg-accent-success' : 'bg-primary'
              }`}
              style={{ width: `${mod.readiness}%` }}
            />
          </div>
          <span className="w-10 shrink-0 text-right text-[11px] font-medium tabular-nums text-foreground">
            {mod.readiness}%
          </span>
        </div>

        <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-foreground-muted">
          <span className="tabular-nums">
            {mod.started}/{mod.topic_count} topics started
          </span>
          <span className="inline-flex items-center gap-1 tabular-nums">
            <Clock className="h-3 w-3" aria-hidden="true" />
            {summary.minutes >= 60
              ? `${Math.round(summary.minutes / 60)}h`
              : `${summary.minutes}m`}
          </span>
          {summary.answered_count < summary.topic_count && (
            <span className="tabular-nums">
              {summary.answered_count}/{summary.topic_count} written up
            </span>
          )}
        </div>
      </div>
    </Link>
  )
}
