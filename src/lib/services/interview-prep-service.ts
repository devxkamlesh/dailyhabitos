/**
 * Roadmap (interview prep) Service
 *
 * Single source of truth for roadmap persistence, reached through
 * /api/my-roadmap/*. The frontend never talks to the database directly.
 *
 * Talks to the SELF-HOSTED Postgres, not Supabase. Migration 023 created the four
 * interview_* tables there and they were never created in the Supabase project, so
 * the Supabase client failed with:
 *
 *   Could not find the table 'public.interview_topic_progress' in the schema cache
 *
 * That makes this the first feature to run entirely on the new database: auth,
 * data and XP all in one place.
 *
 * Roadmap content (22 modules, 300+ topics) is static in src/content. Only
 * per-user state lives in the database, so every method joins stored rows onto
 * the content by topic id rather than storing topic text per user.
 */

import { query, queryOne } from '@/lib/db/pg'
import { allTopics, getModule, getTopic, roadmap } from '@/content'
import type { Topic } from '@/types/content'
import {
  eligibleTopics,
  sampleQuestions,
  type MockConfig,
} from '@/lib/interview-prep/mock-sampling'
import { applyRating, isDue, previewRatings, type RatingPreview } from '@/lib/interview-prep/scheduler'
import {
  buildReviewQueue,
  moduleReadiness,
  overallReadiness,
  summariseDeck,
  weakTopics,
  type QueueEntry,
  type WeakTopic,
} from '@/lib/interview-prep/queue'
import type {
  InterviewCard,
  InterviewMockRun,
  InterviewPrepOverview,
  InterviewReviewLog,
  InterviewTopicProgress,
  MockQuestionResult,
  ProgressStatus,
  ReviewRating,
  ReviewSource,
  TopicWithState,
} from '@/types/interview-prep'

// ============================================
// TYPES
// ============================================

export interface ServiceResult<T> {
  success: boolean
  data?: T
  error?: string
}

export interface SubmitReviewInput {
  topicId: string
  rating: ReviewRating
  durationMs?: number
  source?: ReviewSource
}

export interface SubmitReviewResult {
  card: InterviewCard
  xp_earned: number
  /** False when the review was ahead of schedule, so it earned no XP. */
  rewarded: boolean
  next_due: string
  previews: RatingPreview[]
}

export interface SaveMockRunInput {
  startedAt: string
  endedAt: string
  moduleSlugs: string[]
  budgetMs: number
  questions: MockQuestionResult[]
  abandoned: boolean
}

// ============================================
// ROW MAPPING
// ============================================

/**
 * Postgres returns TIMESTAMPTZ as a Date and DOUBLE PRECISION as a number, while
 * the domain types (shared with the client) use ISO strings. Converting here keeps
 * that boundary in one place instead of scattering `.toISOString()` through the
 * selectors, which are pure and unit-tested against string dates.
 */
function toIso(value: Date | string | null): string | null {
  if (value === null) return null
  return value instanceof Date ? value.toISOString() : value
}

interface CardRow {
  id: string
  user_id: string
  topic_id: string
  module_slug: string
  due: Date
  stability: number
  difficulty: number
  elapsed_days: number
  scheduled_days: number
  learning_steps: number
  reps: number
  lapses: number
  state: number
  last_review: Date | null
  created_at: Date
  updated_at: Date
}

function toCard(row: CardRow): InterviewCard {
  return {
    ...row,
    due: toIso(row.due)!,
    last_review: toIso(row.last_review),
    created_at: toIso(row.created_at)!,
    updated_at: toIso(row.updated_at)!,
  } as InterviewCard
}

const CARD_COLUMNS = `
  id, user_id, topic_id, module_slug, due, stability, difficulty, elapsed_days,
  scheduled_days, learning_steps, reps, lapses, state, last_review, created_at, updated_at
`

interface MockRunRow {
  id: string
  user_id: string
  started_at: Date
  ended_at: Date | null
  module_slugs: string[]
  question_count: number
  budget_ms: number
  questions: MockQuestionResult[]
  score_percent: number | null
  abandoned: boolean
  is_deleted: boolean | null
  created_at: Date
  updated_at: Date
}

function toMockRun(row: MockRunRow): InterviewMockRun {
  return {
    ...row,
    started_at: toIso(row.started_at)!,
    ended_at: toIso(row.ended_at),
    created_at: toIso(row.created_at)!,
    updated_at: toIso(row.updated_at)!,
  } as InterviewMockRun
}

/**
 * Loads the three per-user tables the selectors need.
 *
 * One round of parallel queries rather than per-topic lookups: the roadmap has
 * 300+ topics, so anything per-topic turns a page render into hundreds of queries.
 */
async function loadUserState(userId: string): Promise<{
  progress: Map<string, ProgressStatus>
  cards: Map<string, InterviewCard>
  logs: InterviewReviewLog[]
  error?: string
}> {
  try {
    const [progressRows, cardRows, logRows] = await Promise.all([
      query<{ topic_id: string; status: ProgressStatus }>(
        `SELECT topic_id, status FROM interview_topic_progress
          WHERE user_id = $1 AND is_deleted = false`,
        [userId]
      ),
      query<CardRow>(`SELECT ${CARD_COLUMNS} FROM interview_card WHERE user_id = $1`, [userId]),
      // Capped: the selectors weight recent history, and an unbounded read would
      // grow without limit for a long-term user.
      query<InterviewReviewLog & { reviewed_at: Date; due: Date; created_at: Date }>(
        `SELECT * FROM interview_review_log
          WHERE user_id = $1
          ORDER BY reviewed_at DESC
          LIMIT 5000`,
        [userId]
      ),
    ])

    return {
      progress: new Map(progressRows.map((row) => [row.topic_id, row.status])),
      cards: new Map(cardRows.map((row) => [row.topic_id, toCard(row)])),
      logs: logRows.map((row) => ({
        ...row,
        reviewed_at: toIso(row.reviewed_at)!,
        due: toIso(row.due)!,
        created_at: toIso(row.created_at)!,
      })) as InterviewReviewLog[],
    }
  } catch (error) {
    return {
      progress: new Map(),
      cards: new Map(),
      logs: [],
      error: error instanceof Error ? error.message : 'Failed to load roadmap state',
    }
  }
}

// ============================================
// SERVICE
// ============================================

export const interviewPrepService = {
  /**
   * Dashboard payload: readiness per module, what is due, and weak spots.
   */
  async getOverview(userId: string): Promise<ServiceResult<InterviewPrepOverview>> {
    try {
      const state = await loadUserState(userId)
      if (state.error) return { success: false, error: state.error }

      const now = new Date()
      const modules = moduleReadiness(state.progress, state.cards, state.logs, now)
      const overall = overallReadiness(modules)
      const deck = summariseDeck(allTopics, state.cards, now)

      return {
        success: true,
        data: {
          readiness: overall.readiness,
          topic_count: overall.topic_count,
          started: overall.started,
          counts: overall.counts,
          due_now: deck.due_now,
          due_this_week: deck.due_this_week,
          never_seen: deck.never_seen,
          total_reviews: state.logs.length,
          modules,
        },
      }
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : 'Failed to load overview' }
    }
  },

  /** Every topic in a module, joined with the user's status and card. */
  async getModuleTopics(userId: string, moduleSlug: string): Promise<ServiceResult<TopicWithState[]>> {
    const mod = getModule(moduleSlug)
    if (!mod) return { success: false, error: 'Unknown module' }

    try {
      const state = await loadUserState(userId)
      if (state.error) return { success: false, error: state.error }

      const now = new Date()
      const data: TopicWithState[] = mod.topics.map((topic) => {
        const card = state.cards.get(topic.id) ?? null
        return {
          topic,
          status: state.progress.get(topic.id) ?? 'not_started',
          card,
          is_due: card ? isDue(card, now) : false,
        }
      })

      return { success: true, data }
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : 'Failed to load module' }
    }
  },

  /**
   * Sets self-assessed confidence for one topic.
   *
   * Rejects topic ids that are not in the shipped content, so a malformed or
   * stale client cannot litter the table with rows that will never render.
   */
  async setTopicStatus(
    userId: string,
    topicId: string,
    status: ProgressStatus
  ): Promise<ServiceResult<InterviewTopicProgress>> {
    const topic = getTopic(topicId)
    if (!topic) return { success: false, error: 'Unknown topic' }

    try {
      // ON CONFLICT targets interview_topic_progress_user_topic_key. Also clears
      // is_deleted, so re-rating a topic that was soft-deleted revives it rather
      // than leaving an invisible row that blocks the insert.
      const row = await queryOne<InterviewTopicProgress & { created_at: Date; updated_at: Date }>(
        `INSERT INTO interview_topic_progress (user_id, topic_id, module_slug, status, is_deleted)
         VALUES ($1, $2, $3, $4, false)
         ON CONFLICT (user_id, topic_id) DO UPDATE
            SET status = EXCLUDED.status,
                module_slug = EXCLUDED.module_slug,
                is_deleted = false,
                updated_at = NOW()
         RETURNING *`,
        [userId, topicId, topic.moduleSlug, status]
      )

      if (!row) return { success: false, error: 'Failed to save status' }

      return {
        success: true,
        data: {
          ...row,
          created_at: toIso(row.created_at)!,
          updated_at: toIso(row.updated_at)!,
        } as InterviewTopicProgress,
      }
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : 'Failed to save status' }
    }
  },

  /** The review session: most overdue first, then unseen topics. */
  async getReviewQueue(
    userId: string,
    options: { moduleSlug?: string; limit?: number; newLimit?: number } = {}
  ): Promise<ServiceResult<QueueEntry[]>> {
    try {
      const state = await loadUserState(userId)
      if (state.error) return { success: false, error: state.error }

      const queue = buildReviewQueue(allTopics, state.cards, {
        now: new Date(),
        limit: options.limit ?? 30,
        newLimit: options.newLimit ?? 10,
        moduleSlugs: options.moduleSlug ? [options.moduleSlug] : undefined,
      })

      return { success: true, data: queue }
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : 'Failed to build queue' }
    }
  },

  /**
   * Records one review: advances the FSRS card, appends the immutable log, and
   * awards XP.
   *
   * XP is only awarded when the card was actually due (or brand new). Reviewing
   * ahead of schedule still updates the schedule, because that is honest study,
   * but it earns nothing: otherwise the same card could be rated over and over
   * to farm XP, and the reward system would quietly incentivise wrecking your own
   * review schedule.
   */
  async submitReview(userId: string, input: SubmitReviewInput): Promise<ServiceResult<SubmitReviewResult>> {
    const topic = getTopic(input.topicId)
    if (!topic) return { success: false, error: 'Unknown topic' }

    try {
      const now = new Date()

      const existingRow = await queryOne<CardRow>(
        `SELECT ${CARD_COLUMNS} FROM interview_card WHERE user_id = $1 AND topic_id = $2`,
        [userId, input.topicId]
      )

      const existingCard = existingRow ? toCard(existingRow) : null
      const wasDue = !existingCard || isDue(existingCard, now)

      const { card, log, xp } = applyRating(existingCard, {
        topicId: input.topicId,
        moduleSlug: topic.moduleSlug,
        rating: input.rating,
        now,
        durationMs: input.durationMs,
        source: input.source,
      })

      const xpEarned = wasDue ? xp : 0

      const savedRow = await queryOne<CardRow>(
        `INSERT INTO interview_card (
           user_id, topic_id, module_slug, due, stability, difficulty, elapsed_days,
           scheduled_days, learning_steps, reps, lapses, state, last_review
         )
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
         ON CONFLICT (user_id, topic_id) DO UPDATE
            SET due = EXCLUDED.due,
                stability = EXCLUDED.stability,
                difficulty = EXCLUDED.difficulty,
                elapsed_days = EXCLUDED.elapsed_days,
                scheduled_days = EXCLUDED.scheduled_days,
                learning_steps = EXCLUDED.learning_steps,
                reps = EXCLUDED.reps,
                lapses = EXCLUDED.lapses,
                state = EXCLUDED.state,
                last_review = EXCLUDED.last_review,
                updated_at = NOW()
         RETURNING ${CARD_COLUMNS}`,
        [
          userId,
          card.topic_id,
          card.module_slug,
          card.due,
          card.stability,
          card.difficulty,
          card.elapsed_days,
          card.scheduled_days,
          card.learning_steps,
          card.reps,
          card.lapses,
          card.state,
          card.last_review,
        ]
      )

      if (!savedRow) return { success: false, error: 'Failed to save review' }

      // The log is history, not the source of truth for scheduling. A failed
      // insert is worth recording but must not fail the review the user just did.
      try {
        await query(
          `INSERT INTO interview_review_log (
             user_id, topic_id, module_slug, rating, reviewed_at, state, due, stability,
             difficulty, elapsed_days, scheduled_days, duration_ms, source, xp_earned
           )
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)`,
          [
            userId,
            log.topic_id,
            log.module_slug,
            log.rating,
            log.reviewed_at,
            log.state,
            log.due,
            log.stability,
            log.difficulty,
            log.elapsed_days,
            log.scheduled_days,
            log.duration_ms,
            log.source,
            xpEarned,
          ]
        )
      } catch (logError) {
        console.error(
          '[roadmap] failed to append review log',
          logError instanceof Error ? logError.message : logError
        )
      }

      // First review of a topic means it is now being learned. DO NOTHING rather
      // than DO UPDATE, so a status the user set by hand is left alone:
      // self-assessed confidence and scheduling are deliberately separate signals.
      await query(
        `INSERT INTO interview_topic_progress (user_id, topic_id, module_slug, status, is_deleted)
         VALUES ($1, $2, $3, 'learning', false)
         ON CONFLICT (user_id, topic_id) DO NOTHING`,
        [userId, input.topicId, topic.moduleSlug]
      )

      if (xpEarned > 0) {
        // Best-effort: the review is already recorded, and failing the whole
        // request over a rewards hiccup would lose the FSRS update too.
        try {
          await query(`SELECT add_reward($1, $2, $3, $4, $5, $6)`, [
            userId,
            'xp',
            xpEarned,
            'interview_review',
            null,
            `Reviewed: ${topic.title}`,
          ])
        } catch (rewardError) {
          console.error(
            '[roadmap] failed to award XP',
            rewardError instanceof Error ? rewardError.message : rewardError
          )
        }
      }

      const saved = toCard(savedRow)

      return {
        success: true,
        data: {
          card: saved,
          xp_earned: xpEarned,
          rewarded: xpEarned > 0,
          next_due: saved.due,
          previews: previewRatings(saved, input.topicId, topic.moduleSlug, now),
        },
      }
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : 'Failed to save review' }
    }
  },

  /**
   * Picks the questions for a mock round.
   *
   * Selection happens here, not in the browser, for two reasons: the weighting
   * needs the full review history, and a client that chose its own questions
   * could quietly bias every round toward material it already knows.
   */
  async startMockRound(
    userId: string,
    config: MockConfig
  ): Promise<ServiceResult<{ questions: Topic[]; pool_size: number; budget_ms: number }>> {
    try {
      const state = await loadUserState(userId)
      if (state.error) return { success: false, error: state.error }

      const pool = eligibleTopics(allTopics, config, state.progress)
      const questions = sampleQuestions(allTopics, config, {
        progress: state.progress,
        cards: state.cards,
        logs: state.logs,
      })

      if (questions.length === 0) {
        return { success: false, error: 'No topics match that selection' }
      }

      return {
        success: true,
        data: {
          questions,
          pool_size: pool.length,
          budget_ms: questions.length * config.minutesPerQuestion * 60_000,
        },
      }
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : 'Failed to start round' }
    }
  },

  /** Topics the user keeps failing, worst recall first. */
  async getWeakTopics(userId: string, limit = 10): Promise<ServiceResult<WeakTopic[]>> {
    try {
      const state = await loadUserState(userId)
      if (state.error) return { success: false, error: state.error }
      return { success: true, data: weakTopics(allTopics, state.logs, state.cards, limit) }
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : 'Failed to load weak topics' }
    }
  },

  async listMockRuns(userId: string, limit = 10): Promise<ServiceResult<InterviewMockRun[]>> {
    try {
      const rows = await query<MockRunRow>(
        `SELECT * FROM interview_mock_run
          WHERE user_id = $1 AND is_deleted = false
          ORDER BY started_at DESC
          LIMIT $2`,
        [userId, limit]
      )

      return { success: true, data: rows.map(toMockRun) }
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : 'Failed to load mock runs' }
    }
  },

  /**
   * Stores a finished mock round.
   *
   * Written once at the end rather than updated per question, so an interrupted
   * round leaves no half-scored row behind. The per-question ratings are fed into
   * FSRS separately via submitReview with source 'mock', which is what makes a
   * fumbled mock answer change what you study next.
   */
  async saveMockRun(userId: string, input: SaveMockRunInput): Promise<ServiceResult<InterviewMockRun>> {
    try {
      const answered = input.questions.filter((question) => question.score !== null)
      const scorePercent =
        input.abandoned || answered.length === 0
          ? null
          : Math.round(
              (answered.reduce((sum, question) => sum + (question.score ?? 0), 0) /
                (answered.length * 3)) *
                100
            )

      const row = await queryOne<MockRunRow>(
        `INSERT INTO interview_mock_run (
           user_id, started_at, ended_at, module_slugs, question_count, budget_ms,
           questions, score_percent, abandoned
         )
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
         RETURNING *`,
        [
          userId,
          input.startedAt,
          input.endedAt,
          // node-postgres maps a JS array to a Postgres text[] directly.
          input.moduleSlugs,
          input.questions.length,
          input.budgetMs,
          // jsonb has to be handed over as a JSON string, not an array.
          JSON.stringify(input.questions),
          scorePercent,
          input.abandoned,
        ]
      )

      if (!row) return { success: false, error: 'Failed to save mock run' }
      return { success: true, data: toMockRun(row) }
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : 'Failed to save mock run' }
    }
  },

  /** Static roadmap shape, so the client does not have to bundle all content. */
  getRoadmapSummary() {
    return roadmap.map((mod) => ({
      slug: mod.slug,
      title: mod.title,
      summary: mod.summary,
      badge: mod.badge,
      track: mod.track,
      order: mod.order,
      topic_count: mod.topicCount,
      answered_count: mod.answeredCount,
      minutes: mod.minutes,
    }))
  },
}
