/**
 * Interview Prep - Database & Domain Types
 *
 * Row shapes mirror the tables in supabase/migrations-v4/023_interview_prep.sql
 * exactly: snake_case columns, TIMESTAMPTZ arriving as ISO strings from Supabase.
 *
 * The card columns are deliberately named after the ts-fsrs `Card` fields
 * (elapsed_days, scheduled_days, learning_steps, last_review) so the scheduler
 * only has to convert Date <-> ISO string, with no field renaming in between.
 * Renaming is where scheduling bugs hide.
 */

import type { Topic } from '@/types/content'

// ============================================
// PROGRESS
// ============================================

export const PROGRESS_STATUSES = ['not_started', 'learning', 'confident', 'mastered'] as const
export type ProgressStatus = (typeof PROGRESS_STATUSES)[number]

/** Order used when cycling the control, and for scoring readiness. */
export const PROGRESS_ORDER: ProgressStatus[] = ['not_started', 'learning', 'confident', 'mastered']

/**
 * Weight each status contributes to a module's readiness score.
 *
 * Not linear on purpose: "learning" means you have read it, which is worth far
 * less than being able to explain it, so a module full of half-read topics does
 * not report itself as two-thirds ready.
 */
export const PROGRESS_WEIGHT: Record<ProgressStatus, number> = {
  not_started: 0,
  learning: 0.34,
  confident: 0.7,
  mastered: 1,
}

export interface InterviewTopicProgress {
  id: string
  user_id: string
  /** Content topic id, `${module_slug}/${topic_slug}`. Stable across content edits. */
  topic_id: string
  module_slug: string
  status: ProgressStatus
  is_deleted: boolean
  created_at: string
  updated_at: string
}

// ============================================
// FSRS CARDS
// ============================================

/** ts-fsrs State: 0 New, 1 Learning, 2 Review, 3 Relearning. */
export type CardState = 0 | 1 | 2 | 3

export interface InterviewCard {
  id: string
  user_id: string
  topic_id: string
  module_slug: string
  due: string
  stability: number
  difficulty: number
  elapsed_days: number
  scheduled_days: number
  learning_steps: number
  reps: number
  lapses: number
  state: CardState
  last_review: string | null
  created_at: string
  updated_at: string
}

/** What the scheduler produces for an upsert: no server-owned columns. */
export type InterviewCardWrite = Omit<InterviewCard, 'id' | 'user_id' | 'created_at' | 'updated_at'>

// ============================================
// REVIEW LOG (append-only)
// ============================================

/** ts-fsrs Rating, excluding Manual(0). */
export type ReviewRating = 1 | 2 | 3 | 4

export type ReviewSource = 'review' | 'mock' | 'manual'

export interface InterviewReviewLog {
  id: string
  user_id: string
  topic_id: string
  module_slug: string
  rating: ReviewRating
  reviewed_at: string
  /** Card state *before* this review, which is what makes history replayable. */
  state: CardState
  due: string
  stability: number
  difficulty: number
  elapsed_days: number
  scheduled_days: number
  duration_ms: number
  source: ReviewSource
  xp_earned: number
  created_at: string
}

export type InterviewReviewLogWrite = Omit<InterviewReviewLog, 'id' | 'user_id' | 'created_at' | 'xp_earned'>

// ============================================
// MOCK INTERVIEWS
// ============================================

export interface MockQuestionResult {
  topic_id: string
  /** Self-scored 0-3: blank, shaky, decent, solid. Null when unanswered. */
  score: number | null
  duration_ms: number
}

export interface InterviewMockRun {
  id: string
  user_id: string
  started_at: string
  ended_at: string | null
  module_slugs: string[]
  question_count: number
  budget_ms: number
  questions: MockQuestionResult[]
  /** 0-100, null while in progress or abandoned. */
  score_percent: number | null
  abandoned: boolean
  created_at: string
  updated_at: string
}

// ============================================
// API / VIEW MODELS
// ============================================

export interface ModuleReadiness {
  module_slug: string
  title: string
  badge: string
  order: number
  topic_count: number
  counts: Record<ProgressStatus, number>
  /** Weighted 0-100, not a plain "topics touched" percentage. */
  readiness: number
  started: number
  due_count: number
  reviews: number
}

export interface InterviewPrepOverview {
  readiness: number
  topic_count: number
  started: number
  counts: Record<ProgressStatus, number>
  due_now: number
  due_this_week: number
  never_seen: number
  total_reviews: number
  modules: ModuleReadiness[]
}

/** A topic joined with the user's state, which is what the UI actually renders. */
export interface TopicWithState {
  topic: Topic
  status: ProgressStatus
  card: InterviewCard | null
  is_due: boolean
}
