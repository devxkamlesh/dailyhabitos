'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import { ArrowLeft, Play, Timer } from 'lucide-react'
import { api } from '@/lib/api/client'
import { getModule, getTopic, roadmap } from '@/content'
import {
  breakdownByModule,
  DEFAULT_MOCK_CONFIG,
  MOCK_MINUTES_PER_QUESTION,
  MOCK_QUESTION_COUNTS,
  scoreRun,
  scoreToRating,
  SELF_SCORES,
  type MockConfig,
} from '@/lib/interview-prep/mock-sampling'
import { useMockRuns } from '@/lib/hooks/use-interview-prep'
import type { Topic } from '@/types/content'
import type { InterviewMockRun, MockQuestionResult } from '@/types/interview-prep'

type Phase = 'setup' | 'running' | 'report'

function formatClock(ms: number): string {
  const total = Math.max(0, Math.round(ms / 1000))
  const minutes = Math.floor(total / 60)
  const seconds = total % 60
  return `${minutes}:${String(seconds).padStart(2, '0')}`
}

/**
 * Timed mock interview round.
 *
 * Each self-score is submitted as an FSRS review with source 'mock', so a
 * fumbled answer here changes what the review queue shows tomorrow. The round
 * summary is saved once at the end rather than per question, so an abandoned
 * round leaves no half-scored row behind.
 */
export function MockRunnerClient() {
  const { runs, save } = useMockRuns(5)

  const [config, setConfig] = useState<MockConfig>(DEFAULT_MOCK_CONFIG)
  const [phase, setPhase] = useState<Phase>('setup')
  const [questions, setQuestions] = useState<Topic[]>([])
  const [results, setResults] = useState<MockQuestionResult[]>([])
  const [index, setIndex] = useState(0)
  const [revealed, setRevealed] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [now, setNow] = useState(() => Date.now())
  const [startedAt, setStartedAt] = useState(0)
  const [budgetMs, setBudgetMs] = useState(0)
  const [finished, setFinished] = useState<MockQuestionResult[] | null>(null)

  const questionStartedAt = useRef(0)

  const current = questions[index]
  const elapsed = phase === 'running' ? now - startedAt : 0
  const remaining = Math.max(0, budgetMs - elapsed)

  const finish = useCallback(
    async (answers: MockQuestionResult[], abandoned: boolean) => {
      setBusy(true)

      const endedAt = new Date().toISOString()
      await save({
        startedAt: new Date(startedAt).toISOString(),
        endedAt,
        moduleSlugs: config.moduleSlugs,
        budgetMs,
        questions: answers,
        abandoned,
      })

      setFinished(answers)
      setPhase('report')
      setBusy(false)
    },
    [budgetMs, config.moduleSlugs, save, startedAt]
  )

  /**
   * The countdown drives both the clock and the time-up transition from inside
   * the interval callback, so there is no state update in an effect body.
   */
  useEffect(() => {
    if (phase !== 'running') return

    const id = setInterval(() => {
      const at = Date.now()
      setNow(at)

      if (at - startedAt >= budgetMs) {
        clearInterval(id)
        // Unanswered questions are recorded with a null score, not a zero.
        const answered = new Set(results.map((entry) => entry.topic_id))
        void finish(
          [
            ...results,
            ...questions
              .filter((topic) => !answered.has(topic.id))
              .map((topic) => ({ topic_id: topic.id, score: null, duration_ms: 0 })),
          ],
          false
        )
      }
    }, 500)

    return () => clearInterval(id)
  }, [phase, startedAt, budgetMs, results, questions, finish])

  const start = useCallback(async () => {
    setBusy(true)
    setError(null)

    const response = await api.interviewPrep.startMockRound(config)

    if (!response.success || !response.data) {
      setError(response.error ?? 'Could not start the round')
      setBusy(false)
      return
    }

    const at = Date.now()
    setQuestions(response.data.questions)
    setBudgetMs(response.data.budget_ms)
    setStartedAt(at)
    setNow(at)
    questionStartedAt.current = at
    setResults([])
    setIndex(0)
    setRevealed(false)
    setFinished(null)
    setPhase('running')
    setBusy(false)
  }, [config])

  const score = useCallback(
    async (value: number) => {
      if (!current || busy) return

      setBusy(true)
      const at = Date.now()
      const answer: MockQuestionResult = {
        topic_id: current.id,
        score: value,
        duration_ms: at - questionStartedAt.current,
      }

      // Feed the self-score straight into the schedule.
      await api.interviewPrep.submitReview({
        topicId: current.id,
        rating: scoreToRating(value),
        durationMs: answer.duration_ms,
        source: 'mock',
      })

      const next = [...results, answer]
      setResults(next)
      setRevealed(false)
      questionStartedAt.current = at
      setBusy(false)

      if (index + 1 >= questions.length) {
        void finish(next, false)
        return
      }

      setIndex(index + 1)
    },
    [busy, current, finish, index, questions.length, results]
  )

  if (phase === 'setup') {
    return (
      <MockSetup
        config={config}
        onChange={setConfig}
        onStart={start}
        busy={busy}
        error={error}
        runs={runs}
      />
    )
  }

  if (phase === 'running' && current) {
    return (
      <div className="space-y-4">
        <div className="flex items-center gap-4">
          <div
            className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface"
            role="progressbar"
            aria-label="Round progress"
            aria-valuenow={index}
            aria-valuemin={0}
            aria-valuemax={questions.length}
          >
            <div
              className="h-full rounded-full bg-primary transition-[width]"
              style={{ width: `${(index / questions.length) * 100}%` }}
            />
          </div>
          <span
            className={`w-16 text-right text-sm font-semibold tabular-nums ${
              remaining < 30_000 ? 'text-accent-error' : 'text-foreground-muted'
            }`}
          >
            {formatClock(remaining)}
          </span>
        </div>

        <div className="overflow-hidden rounded-2xl border border-border bg-card">
          <div className="flex items-center justify-between border-b border-border px-5 py-3">
            <div>
              <p className="text-sm font-medium text-foreground">
                Question {index + 1} of {questions.length}
              </p>
              <p className="text-xs text-foreground-muted">
                {current.moduleTitle} · {current.sectionTitle}
              </p>
            </div>
            <Timer className="h-4 w-4 text-foreground-muted" />
          </div>

          <div className="px-6 py-8">
            <p className="text-lg font-medium leading-relaxed text-foreground">{current.prompt}</p>
            <p className="mt-3 text-xs text-foreground-muted">
              Answer out loud, as you would to an interviewer. Then reveal and score yourself honestly.
            </p>

            {revealed && (
              <div className="mt-6 border-t border-border pt-6">
                {current.answer ? (
                  <p className="text-sm leading-relaxed text-foreground-muted">{current.answer}</p>
                ) : (
                  <p className="text-sm text-foreground-muted">
                    No written answer. Score whether you could have explained it.
                  </p>
                )}
              </div>
            )}
          </div>

          <div className="border-t border-border p-4">
            {revealed ? (
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {SELF_SCORES.map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    disabled={busy}
                    onClick={() => void score(option.value)}
                    className="rounded-xl border border-border bg-surface px-3 py-2.5 text-left transition-colors hover:border-border-hover disabled:opacity-60"
                  >
                    <span className="block text-sm font-medium text-foreground">{option.label}</span>
                    <span className="mt-0.5 block text-[11px] text-foreground-muted">{option.hint}</span>
                  </button>
                ))}
              </div>
            ) : (
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setRevealed(true)}
                  className="rounded-xl border border-border bg-surface px-4 py-2 text-sm font-medium text-foreground transition-colors hover:border-border-hover"
                >
                  Reveal and score
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => {
                    const answered = new Set(results.map((entry) => entry.topic_id))
                    void finish(
                      [
                        ...results,
                        ...questions
                          .filter((topic) => !answered.has(topic.id))
                          .map((topic) => ({ topic_id: topic.id, score: null, duration_ms: 0 })),
                      ],
                      true
                    )
                  }}
                  className="rounded-xl px-4 py-2 text-sm font-medium text-foreground-muted transition-colors hover:text-foreground"
                >
                  Abandon round
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    )
  }

  if (phase === 'report' && finished) {
    return <MockReport questions={finished} onAgain={() => setPhase('setup')} />
  }

  return (
    <div className="rounded-2xl border border-border bg-card px-5 py-10 text-center text-sm text-foreground-muted">
      Nothing to ask. Widen the module selection and try again.
    </div>
  )
}

function MockSetup({
  config,
  onChange,
  onStart,
  busy,
  error,
  runs,
}: {
  config: MockConfig
  onChange: (config: MockConfig) => void
  onStart: () => void
  busy: boolean
  error: string | null
  runs: InterviewMockRun[]
}) {
  function toggleModule(slug: string) {
    onChange({
      ...config,
      moduleSlugs: config.moduleSlugs.includes(slug)
        ? config.moduleSlugs.filter((entry) => entry !== slug)
        : [...config.moduleSlugs, slug],
    })
  }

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
        <h1 className="mt-3 text-2xl font-bold tracking-tight text-foreground">Mock interview</h1>
        <p className="mt-1 max-w-2xl text-sm text-foreground-muted">
          Randomised questions, a countdown, and honest self-scoring. Low scores get pushed back into
          your review queue, so a bad round changes what you study next.
        </p>
      </div>

      <div className="rounded-2xl border border-border bg-card">
        <div className="flex items-center justify-between border-b border-border px-5 py-3">
          <h2 className="text-sm font-semibold text-foreground">Modules</h2>
          <span className="text-xs text-foreground-muted">
            {config.moduleSlugs.length === 0
              ? 'nothing selected means the whole roadmap'
              : `${config.moduleSlugs.length} selected`}
          </span>
        </div>
        <div className="flex flex-wrap gap-1.5 px-5 py-4">
          {roadmap.map((mod) => {
            const active = config.moduleSlugs.includes(mod.slug)
            return (
              <button
                key={mod.slug}
                type="button"
                aria-pressed={active}
                onClick={() => toggleModule(mod.slug)}
                className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                  active
                    ? 'border-primary/50 bg-primary/10 text-primary'
                    : 'border-border text-foreground-muted hover:text-foreground'
                }`}
              >
                {mod.title}
              </button>
            )
          })}
        </div>
      </div>

      <div className="rounded-2xl border border-border bg-card">
        <h2 className="border-b border-border px-5 py-3 text-sm font-semibold text-foreground">Round</h2>

        <div className="space-y-5 px-5 py-4">
          <Choice
            label="Questions"
            options={MOCK_QUESTION_COUNTS}
            value={config.questionCount}
            format={(value) => String(value)}
            onSelect={(value) => onChange({ ...config, questionCount: value })}
          />
          <Choice
            label="Minutes per question"
            options={MOCK_MINUTES_PER_QUESTION}
            value={config.minutesPerQuestion}
            format={(value) => `${value}m`}
            onSelect={(value) => onChange({ ...config, minutesPerQuestion: value })}
          />

          <Toggle
            label="Weight toward weak topics"
            hint="Failed and unseen topics get picked more often."
            checked={config.weakFirst}
            onChange={(weakFirst) => onChange({ ...config, weakFirst })}
          />
          <Toggle
            label="Skip mastered topics"
            hint="Leaves out anything you marked mastered."
            checked={config.excludeMastered}
            onChange={(excludeMastered) => onChange({ ...config, excludeMastered })}
          />
        </div>

        {error && (
          <p role="alert" className="mx-5 mb-4 rounded-xl border border-accent-error/30 bg-accent-error/5 px-3 py-2 text-xs text-accent-error">
            {error}
          </p>
        )}

        <div className="flex items-center gap-3 border-t border-border px-5 py-4">
          <button
            type="button"
            disabled={busy}
            onClick={onStart}
            className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2 text-sm font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-60"
          >
            <Play className="h-4 w-4" />
            {busy ? 'Starting…' : `Start ${config.questionCount}-question round`}
          </button>
          <span className="text-xs text-foreground-muted">
            {config.questionCount * config.minutesPerQuestion} minute budget
          </span>
        </div>
      </div>

      {runs.length > 0 && (
        <div className="rounded-2xl border border-border bg-card">
          <h2 className="border-b border-border px-5 py-3 text-sm font-semibold text-foreground">
            Recent rounds
          </h2>
          <ul className="divide-y divide-border">
            {runs.map((run) => (
              <li key={run.id} className="flex items-center gap-3 px-5 py-2.5 text-xs">
                <span className="w-10 shrink-0 font-semibold tabular-nums text-foreground">
                  {run.score_percent === null ? '—' : `${run.score_percent}%`}
                </span>
                <span className="min-w-0 flex-1 truncate text-foreground-muted">
                  {run.module_slugs.length === 0
                    ? 'All modules'
                    : run.module_slugs.map((slug) => getModule(slug)?.badge ?? slug).join(' ')}
                </span>
                <span className="shrink-0 tabular-nums text-foreground-muted">
                  {run.questions.length}q
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}

function Choice<T extends number>({
  label,
  options,
  value,
  format,
  onSelect,
}: {
  label: string
  options: readonly T[]
  value: T
  format: (value: T) => string
  onSelect: (value: T) => void
}) {
  return (
    <div>
      <p className="mb-1.5 text-xs text-foreground-muted">{label}</p>
      <div role="group" aria-label={label} className="flex gap-1.5">
        {options.map((option) => (
          <button
            key={option}
            type="button"
            aria-pressed={option === value}
            onClick={() => onSelect(option)}
            className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
              option === value
                ? 'border-border-hover bg-surface text-foreground'
                : 'border-border text-foreground-muted hover:text-foreground'
            }`}
          >
            {format(option)}
          </button>
        ))}
      </div>
    </div>
  )
}

function Toggle({
  label,
  hint,
  checked,
  onChange,
}: {
  label: string
  hint: string
  checked: boolean
  onChange: (checked: boolean) => void
}) {
  return (
    <label className="flex cursor-pointer items-start gap-2.5">
      <input
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        className="mt-0.5 h-4 w-4"
      />
      <span>
        <span className="block text-xs text-foreground">{label}</span>
        <span className="block text-[11px] text-foreground-muted">{hint}</span>
      </span>
    </label>
  )
}

function MockReport({
  questions,
  onAgain,
}: {
  questions: MockQuestionResult[]
  onAgain: () => void
}) {
  const answered = questions.filter((question) => question.score !== null)
  const percent = scoreRun(questions)

  const breakdown = useMemo(
    () => breakdownByModule(questions, (topicId) => getTopic(topicId)?.moduleSlug ?? 'unknown'),
    [questions]
  )

  const weakest = questions
    .filter((question) => question.score !== null && question.score < 2)
    .map((question) => ({ question, topic: getTopic(question.topic_id) }))
    .filter((entry) => entry.topic)

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">Round report</h1>
        <p className="mt-1 text-sm text-foreground-muted">
          {answered.length} of {questions.length} answered. Weak answers are already back in your
          review queue.
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border border-border bg-card p-5">
          <p className="text-xs uppercase tracking-wide text-foreground-muted">Score</p>
          <p
            className={`mt-2 text-2xl font-bold tabular-nums ${
              percent >= 70 ? 'text-accent-success' : 'text-accent-warning'
            }`}
          >
            {percent}%
          </p>
        </div>
        <div className="rounded-2xl border border-border bg-card p-5">
          <p className="text-xs uppercase tracking-wide text-foreground-muted">Answered</p>
          <p className="mt-2 text-2xl font-bold tabular-nums text-foreground">
            {answered.length}/{questions.length}
          </p>
        </div>
        <div className="rounded-2xl border border-border bg-card p-5">
          <p className="text-xs uppercase tracking-wide text-foreground-muted">Weak answers</p>
          <p
            className={`mt-2 text-2xl font-bold tabular-nums ${
              weakest.length > 0 ? 'text-accent-warning' : 'text-accent-success'
            }`}
          >
            {weakest.length}
          </p>
        </div>
      </div>

      <div className="rounded-2xl border border-border bg-card">
        <h2 className="border-b border-border px-5 py-3 text-sm font-semibold text-foreground">
          By module, weakest first
        </h2>
        {breakdown.length === 0 ? (
          <p className="px-5 py-8 text-center text-xs text-foreground-muted">
            The round ended before anything was scored.
          </p>
        ) : (
          <ul className="divide-y divide-border">
            {breakdown.map((entry) => {
              const mod = getModule(entry.module_slug)
              return (
                <li key={entry.module_slug} className="px-5 py-3">
                  <div className="flex items-center justify-between text-xs">
                    <Link
                      href={`/my-roadmap/${entry.module_slug}`}
                      className="text-foreground transition-colors hover:text-primary"
                    >
                      {mod?.title ?? entry.module_slug}
                    </Link>
                    <span className="tabular-nums text-foreground-muted">
                      {entry.percent}% · {entry.asked}q
                    </span>
                  </div>
                  <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-surface">
                    <div
                      className={`h-full rounded-full ${
                        entry.percent >= 70 ? 'bg-accent-success' : 'bg-accent-warning'
                      }`}
                      style={{ width: `${entry.percent}%` }}
                    />
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </div>

      {weakest.length > 0 && (
        <div className="rounded-2xl border border-border bg-card">
          <h2 className="border-b border-border px-5 py-3 text-sm font-semibold text-foreground">
            Go back over these
          </h2>
          <ul className="divide-y divide-border">
            {weakest.map(({ question, topic }) => (
              <li key={question.topic_id} className="flex items-center gap-3 px-5 py-2.5">
                <Link
                  href={`/my-roadmap/${topic!.moduleSlug}`}
                  className="min-w-0 flex-1 truncate text-sm text-foreground transition-colors hover:text-primary"
                >
                  {topic!.title}
                </Link>
                <span
                  className={`shrink-0 rounded-md px-2 py-0.5 text-[10px] font-semibold ${
                    question.score === 0
                      ? 'bg-accent-error/15 text-accent-error'
                      : 'bg-accent-warning/15 text-accent-warning'
                  }`}
                >
                  {SELF_SCORES[question.score ?? 0]?.label}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="flex gap-2">
        <button
          type="button"
          onClick={onAgain}
          className="rounded-xl bg-primary px-4 py-2 text-sm font-medium text-white transition-opacity hover:opacity-90"
        >
          Another round
        </button>
        <Link
          href="/my-roadmap/review"
          className="rounded-xl border border-border px-4 py-2 text-sm font-medium text-foreground-muted transition-colors hover:text-foreground"
        >
          Review the weak ones
        </Link>
      </div>
    </div>
  )
}
