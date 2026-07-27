'use client'

import { useState } from 'react'
import Link from 'next/link'
import { ArrowLeft, ChevronDown, Play } from 'lucide-react'
import { useInterviewModule } from '@/lib/hooks/use-interview-prep'
import { DIFFICULTY_LABEL, formatDue } from '@/lib/interview-prep/status'
import type { TopicWithState } from '@/types/interview-prep'
import { StatusCycle, StatusPicker } from './StatusControl'

/**
 * A module's topic list, grouped by the section headings from the content files.
 *
 * The whole module is fetched in one request and status changes are optimistic,
 * because a 50-topic list where every click waits on a round trip feels broken.
 */
export function ModuleTopicsClient({
  slug,
  title,
  summary,
  initialTopics,
}: {
  slug: string
  title: string
  summary: string
  initialTopics?: TopicWithState[]
}) {
  const { topics, loading, error, setStatus } = useInterviewModule(slug, initialTopics)
  const [expanded, setExpanded] = useState<string | null>(null)

  const sections = groupBySection(topics)
  const dueCount = topics.filter((entry) => entry.is_due).length
  const answered = topics.filter((entry) => entry.topic.answer).length

  return (
    <div className="space-y-6">
      <div>
        <Link
          href="/my-roadmap"
          className="inline-flex items-center gap-1.5 text-xs text-foreground-muted transition-colors hover:text-foreground"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          My Roadmap
        </Link>

        <div className="mt-3 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-foreground">{title}</h1>
            <p className="mt-1 max-w-2xl text-sm text-foreground-muted">{summary}</p>
          </div>

          <Link
            href={`/my-roadmap/review?module=${slug}`}
            className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2 text-sm font-medium text-white transition-opacity hover:opacity-90"
          >
            <Play className="h-4 w-4" />
            {dueCount > 0 ? `Review ${dueCount} due` : 'Review this module'}
          </Link>
        </div>

        <p className="mt-3 text-xs text-foreground-muted">
          {topics.length} topics · {answered} with a written answer
        </p>
      </div>

      {error && (
        <p role="alert" className="rounded-xl border border-accent-error/30 bg-accent-error/5 px-4 py-3 text-xs text-accent-error">
          {error}
        </p>
      )}

      {loading && topics.length === 0 ? (
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, index) => (
            <div key={index} className="h-40 animate-pulse rounded-2xl border border-border bg-card" />
          ))}
        </div>
      ) : (
        <div className="space-y-4">
          {sections.map((section) => (
            <section key={section.title} className="overflow-hidden rounded-2xl border border-border bg-card">
              <h2 className="border-b border-border px-4 py-3 text-xs font-semibold uppercase tracking-wide text-foreground-muted">
                {section.title}
              </h2>

              <ul className="divide-y divide-border">
                {section.entries.map((entry) => {
                  const isOpen = expanded === entry.topic.id

                  return (
                    <li key={entry.topic.id}>
                      <div className="flex items-center gap-3 px-4 py-2.5">
                        <StatusCycle
                          topicId={entry.topic.id}
                          status={entry.status}
                          title={entry.topic.title}
                          onChange={setStatus}
                        />

                        <button
                          type="button"
                          onClick={() => setExpanded(isOpen ? null : entry.topic.id)}
                          aria-expanded={isOpen}
                          className="flex min-w-0 flex-1 items-center gap-2 text-left"
                        >
                          <span className="min-w-0 truncate text-sm text-foreground">{entry.topic.title}</span>
                          <ChevronDown
                            aria-hidden
                            className={`h-3.5 w-3.5 shrink-0 text-foreground-muted transition-transform ${isOpen ? 'rotate-180' : ''}`}
                          />
                        </button>

                        {entry.topic.difficulty !== 'core' && (
                          <span className="hidden shrink-0 rounded-md border border-border px-1.5 py-0.5 text-[10px] text-foreground-muted sm:block">
                            {DIFFICULTY_LABEL[entry.topic.difficulty]}
                          </span>
                        )}

                        <span
                          className={`hidden w-20 shrink-0 text-right text-[11px] tabular-nums sm:block ${
                            entry.is_due ? 'text-accent-warning' : 'text-foreground-muted'
                          }`}
                        >
                          {formatDue(entry.card?.due ?? null)}
                        </span>
                      </div>

                      {isOpen && (
                        <div className="border-t border-border bg-surface/40 px-4 py-4">
                          <p className="text-sm font-medium leading-relaxed text-foreground">
                            {entry.topic.prompt}
                          </p>

                          {entry.topic.answer ? (
                            <p className="mt-3 text-sm leading-relaxed text-foreground-muted">
                              {entry.topic.answer}
                            </p>
                          ) : (
                            <p className="mt-3 text-xs text-foreground-muted">
                              No written answer for this topic yet.
                            </p>
                          )}

                          <div className="mt-4 flex flex-wrap items-center gap-4">
                            <StatusPicker
                              topicId={entry.topic.id}
                              status={entry.status}
                              onChange={setStatus}
                            />
                            {entry.card && (
                              <span className="text-[11px] text-foreground-muted tabular-nums">
                                {entry.card.reps} review{entry.card.reps === 1 ? '' : 's'}
                                {entry.card.lapses > 0 && `, ${entry.card.lapses} lapse${entry.card.lapses === 1 ? '' : 's'}`}
                              </span>
                            )}
                          </div>
                        </div>
                      )}
                    </li>
                  )
                })}
              </ul>
            </section>
          ))}
        </div>
      )}
    </div>
  )
}

/**
 * Rebuilds the section grouping from the topics' own sectionTitle.
 *
 * Insertion order is preserved rather than sorted, because the content files
 * order sections pedagogically (basics before async before DOM).
 */
function groupBySection(topics: TopicWithState[]): Array<{ title: string; entries: TopicWithState[] }> {
  const groups = new Map<string, TopicWithState[]>()

  for (const entry of topics) {
    const existing = groups.get(entry.topic.sectionTitle)
    if (existing) existing.push(entry)
    else groups.set(entry.topic.sectionTitle, [entry])
  }

  return Array.from(groups, ([title, entries]) => ({ title, entries }))
}
