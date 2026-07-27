'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { ArrowLeft, Sparkles } from 'lucide-react'
import { useReviewQueue, type QueueItem } from '@/lib/hooks/use-interview-prep'
import { formatDue } from '@/lib/interview-prep/status'
import { RATING_HINTS, RATING_LABELS, RATINGS } from '@/lib/interview-prep/scheduler'
import type { ReviewRating } from '@/types/interview-prep'

interface Result {
  topicId: string
  rating: ReviewRating
  xp: number
}

/**
 * Spaced repetition review session.
 *
 * The queue is snapshotted when the session starts. Rating a card immediately
 * makes it no longer due, so following the live queue would reorder the list
 * underneath the user mid-session.
 */
export function ReviewSessionClient({ moduleSlug }: { moduleSlug?: string }) {
  const { queue, loading, error, reload, submit } = useReviewQueue({ module: moduleSlug })

  const [session, setSession] = useState<QueueItem[] | null>(null)
  const [index, setIndex] = useState(0)
  const [revealed, setRevealed] = useState(false)
  const [results, setResults] = useState<Result[]>([])
  const [saving, setSaving] = useState(false)
  const shownAt = useRef(0)

  const current = session?.[index]

  const start = useCallback(() => {
    if (!queue || queue.length === 0) return
    setSession(queue)
    setIndex(0)
    setRevealed(false)
    setResults([])
    shownAt.current = Date.now()
  }, [queue])

  const reveal = useCallback(() => setRevealed(true), [])

  const rate = useCallback(
    async (rating: ReviewRating) => {
      if (!current || saving) return

      setSaving(true)
      const durationMs = shownAt.current > 0 ? Date.now() - shownAt.current : 0
      const response = await submit(current.topic.id, rating, durationMs, moduleSlug ? 'review' : 'review')

      setResults((previous) => [
        ...previous,
        { topicId: current.topic.id, rating, xp: response?.xp_earned ?? 0 },
      ])
      setRevealed(false)
      setIndex((previous) => previous + 1)
      shownAt.current = Date.now()
      setSaving(false)
    },
    [current, moduleSlug, saving, submit]
  )

  // Keyboard first: space reveals, 1-4 rate. Thirty cards by mouse is a chore.
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.metaKey || event.ctrlKey || event.altKey || !current) return
      const target = event.target as HTMLElement | null
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return

      if (!revealed && (event.key === ' ' || event.key === 'Enter')) {
        event.preventDefault()
        reveal()
        return
      }

      if (revealed && ['1', '2', '3', '4'].includes(event.key)) {
        event.preventDefault()
        void rate(Number(event.key) as ReviewRating)
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [current, revealed, reveal, rate])

  if (loading) {
    return <div className="h-64 animate-pulse rounded-2xl border border-border bg-card" />
  }

  return (
    <div className="space-y-4">
      <Link
        href={moduleSlug ? `/my-roadmap/${moduleSlug}` : '/my-roadmap'}
        className="inline-flex items-center gap-1.5 text-xs text-foreground-muted transition-colors hover:text-foreground"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back
      </Link>

      {error && (
        <p role="alert" className="rounded-xl border border-accent-error/30 bg-accent-error/5 px-4 py-3 text-xs text-accent-error">
          {error}
        </p>
      )}

      {session === null ? (
        <SessionIntro queue={queue ?? []} onStart={start} />
      ) : !current ? (
        <SessionSummary
          results={results}
          onAgain={() => {
            setSession(null)
            void reload()
          }}
        />
      ) : (
        <>
          <div className="flex items-center gap-4">
            <div
              className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface"
              role="progressbar"
              aria-label="Session progress"
              aria-valuenow={index}
              aria-valuemin={0}
              aria-valuemax={session.length}
            >
              <div
                className="h-full rounded-full bg-primary transition-[width]"
                style={{ width: `${(index / session.length) * 100}%` }}
              />
            </div>
            <span className="text-xs tabular-nums text-foreground-muted">
              {index + 1} / {session.length}
            </span>
          </div>

          <div className="overflow-hidden rounded-2xl border border-border bg-card">
            <div className="flex items-center justify-between border-b border-border px-5 py-3">
              <div>
                <p className="text-sm font-medium text-foreground">{current.topic.moduleTitle}</p>
                <p className="text-xs text-foreground-muted">{current.topic.sectionTitle}</p>
              </div>
              <span
                className={`rounded-md px-2 py-0.5 text-[10px] font-semibold ${
                  current.reason === 'new'
                    ? 'bg-primary/15 text-primary'
                    : current.overdue_days > 3
                      ? 'bg-accent-warning/15 text-accent-warning'
                      : 'bg-surface text-foreground-muted'
                }`}
              >
                {current.reason === 'new'
                  ? 'New'
                  : current.overdue_days > 0
                    ? `${current.overdue_days}d overdue`
                    : 'Due'}
              </span>
            </div>

            <div className="px-6 py-8">
              <p className="text-lg font-medium leading-relaxed text-foreground">{current.topic.prompt}</p>

              {revealed ? (
                <div className="mt-6 border-t border-border pt-6">
                  {current.topic.answer ? (
                    <p className="text-sm leading-relaxed text-foreground-muted">{current.topic.answer}</p>
                  ) : (
                    <p className="text-sm text-foreground-muted">
                      No written answer. Score whether you could have explained it.
                    </p>
                  )}
                </div>
              ) : (
                <button
                  type="button"
                  onClick={reveal}
                  className="mt-6 inline-flex items-center gap-2 rounded-xl border border-border bg-surface px-4 py-2.5 text-sm font-medium text-foreground transition-colors hover:border-border-hover"
                >
                  Show answer
                  <kbd className="rounded border border-border px-1 text-[10px] text-foreground-muted">space</kbd>
                </button>
              )}
            </div>

            {revealed && (
              <div className="grid grid-cols-2 gap-2 border-t border-border p-4 sm:grid-cols-4">
                {RATINGS.map((rating) => (
                  <button
                    key={rating}
                    type="button"
                    disabled={saving}
                    onClick={() => void rate(rating)}
                    className="rounded-xl border border-border bg-surface px-3 py-2.5 text-left transition-colors hover:border-border-hover disabled:opacity-60"
                  >
                    <span className="flex items-center justify-between text-sm font-medium text-foreground">
                      {RATING_LABELS[rating]}
                      <kbd className="rounded border border-border px-1 text-[10px] text-foreground-muted">
                        {rating}
                      </kbd>
                    </span>
                    <span className="mt-0.5 block text-[11px] text-foreground-muted">
                      {RATING_HINTS[rating]}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <p className="text-center text-xs text-foreground-muted">
            Answer out loud before revealing. Rating yourself generously is how a schedule rots.
          </p>
        </>
      )}
    </div>
  )
}

function SessionIntro({ queue, onStart }: { queue: QueueItem[]; onStart: () => void }) {
  if (queue.length === 0) {
    return (
      <div className="rounded-2xl border border-border bg-card px-5 py-10 text-center">
        <p className="text-sm font-medium text-foreground">Nothing due right now</p>
        <p className="mx-auto mt-1 max-w-md text-xs text-foreground-muted">
          Every card here is scheduled for later. Open a module to start new topics.
        </p>
        <Link
          href="/my-roadmap"
          className="mt-5 inline-flex rounded-xl border border-border bg-surface px-4 py-2 text-sm font-medium text-foreground transition-colors hover:border-border-hover"
        >
          Browse modules
        </Link>
      </div>
    )
  }

  const due = queue.filter((entry) => entry.reason === 'due').length
  const fresh = queue.length - due
  const mostOverdue = queue.reduce((max, entry) => Math.max(max, entry.overdue_days), 0)

  return (
    <div className="rounded-2xl border border-border bg-card px-5 py-6">
      <p className="text-3xl font-bold tabular-nums text-foreground">{queue.length}</p>
      <p className="mt-1 text-xs text-foreground-muted">
        {due} due{fresh > 0 && `, ${fresh} new`}
        {mostOverdue > 0 && ` · most overdue by ${mostOverdue}d`}
      </p>

      <p className="mt-4 max-w-lg text-sm text-foreground-muted">
        Most overdue first, then unseen topics. XP is only awarded for cards that are actually due, so
        grinding the same card early earns nothing.
      </p>

      <button
        type="button"
        onClick={onStart}
        className="mt-5 inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2 text-sm font-medium text-white transition-opacity hover:opacity-90"
      >
        Start session
      </button>
    </div>
  )
}

function SessionSummary({ results, onAgain }: { results: Result[]; onAgain: () => void }) {
  const recalled = results.filter((entry) => entry.rating > 1).length
  const percent = results.length > 0 ? Math.round((recalled / results.length) * 100) : 0
  const xp = results.reduce((sum, entry) => sum + entry.xp, 0)

  return (
    <div className="rounded-2xl border border-border bg-card px-5 py-6">
      <p className="text-3xl font-bold tabular-nums text-foreground">{percent}%</p>
      <p className="mt-1 text-xs text-foreground-muted">
        recalled without failing, across {results.length} card{results.length === 1 ? '' : 's'}
      </p>

      {xp > 0 && (
        <p className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-accent-success/10 px-2.5 py-1 text-xs font-medium text-accent-success">
          <Sparkles className="h-3.5 w-3.5" />+{xp} XP
        </p>
      )}

      <ul className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {RATINGS.map((rating) => (
          <li key={rating} className="rounded-xl border border-border bg-surface px-3 py-2">
            <p className="text-xs text-foreground-muted">{RATING_LABELS[rating]}</p>
            <p className="text-lg font-bold tabular-nums text-foreground">
              {results.filter((entry) => entry.rating === rating).length}
            </p>
          </li>
        ))}
      </ul>

      <div className="mt-5 flex gap-2">
        <button
          type="button"
          onClick={onAgain}
          className="rounded-xl bg-primary px-4 py-2 text-sm font-medium text-white transition-opacity hover:opacity-90"
        >
          Next batch
        </button>
        <Link
          href="/my-roadmap"
          className="rounded-xl border border-border px-4 py-2 text-sm font-medium text-foreground-muted transition-colors hover:text-foreground"
        >
          Done
        </Link>
      </div>
    </div>
  )
}
