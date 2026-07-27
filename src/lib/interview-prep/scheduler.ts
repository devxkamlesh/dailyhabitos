/**
 * Interview Prep - FSRS Scheduler
 *
 * Wraps `ts-fsrs` (the Free Spaced Repetition Scheduler). The algorithm itself is
 * not reimplemented here; this module only translates between its `Card` type
 * (Date objects) and our database rows (ISO strings), and builds the immutable
 * review log entry.
 *
 * Pure and side-effect free, so it is unit-testable without Supabase and can run
 * on either side of the wire.
 */

import {
  createEmptyCard,
  fsrs,
  generatorParameters,
  Rating,
  State,
  type Card,
  type Grade,
} from 'ts-fsrs'
import type {
  CardState,
  InterviewCard,
  InterviewCardWrite,
  InterviewReviewLogWrite,
  ReviewRating,
  ReviewSource,
} from '@/types/interview-prep'

/**
 * Fuzz is enabled so a batch of topics reviewed on the same day does not all
 * fall due again on the same day. Without it a 300-topic roadmap collapses into
 * a handful of unmanageable review spikes.
 */
const scheduler = fsrs(
  generatorParameters({
    request_retention: 0.9,
    enable_fuzz: true,
  })
)

export const RATINGS: ReviewRating[] = [Rating.Again, Rating.Hard, Rating.Good, Rating.Easy]

export const RATING_LABELS: Record<ReviewRating, string> = {
  [Rating.Again]: 'Again',
  [Rating.Hard]: 'Hard',
  [Rating.Good]: 'Good',
  [Rating.Easy]: 'Easy',
}

export const RATING_HINTS: Record<ReviewRating, string> = {
  [Rating.Again]: 'Blank or wrong',
  [Rating.Hard]: 'Got there, painfully',
  [Rating.Good]: 'Solid',
  [Rating.Easy]: 'Instant',
}

export const CARD_STATE_LABELS: Record<number, string> = {
  [State.New]: 'New',
  [State.Learning]: 'Learning',
  [State.Review]: 'Review',
  [State.Relearning]: 'Relearning',
}

/**
 * XP awarded per review, by rating.
 *
 * A failed recall still pays, because showing up and being honest is the
 * behaviour worth reinforcing. Rating yourself down must never cost XP, or the
 * incentive quietly corrupts the schedule.
 */
export const REVIEW_XP: Record<ReviewRating, number> = {
  [Rating.Again]: 1,
  [Rating.Hard]: 2,
  [Rating.Good]: 2,
  [Rating.Easy]: 1,
}

// ============================================
// CONVERSION
// ============================================

function toIso(date: Date): string {
  return date.toISOString()
}

export function toFsrsCard(row: Pick<
  InterviewCard,
  | 'due'
  | 'stability'
  | 'difficulty'
  | 'elapsed_days'
  | 'scheduled_days'
  | 'learning_steps'
  | 'reps'
  | 'lapses'
  | 'state'
  | 'last_review'
>): Card {
  return {
    due: new Date(row.due),
    stability: row.stability,
    difficulty: row.difficulty,
    elapsed_days: row.elapsed_days,
    scheduled_days: row.scheduled_days,
    learning_steps: row.learning_steps,
    reps: row.reps,
    lapses: row.lapses,
    state: row.state,
    ...(row.last_review ? { last_review: new Date(row.last_review) } : {}),
  }
}

export function fromFsrsCard(card: Card, topicId: string, moduleSlug: string): InterviewCardWrite {
  return {
    topic_id: topicId,
    module_slug: moduleSlug,
    due: toIso(card.due),
    stability: card.stability,
    difficulty: card.difficulty,
    elapsed_days: card.elapsed_days,
    scheduled_days: card.scheduled_days,
    learning_steps: card.learning_steps,
    reps: card.reps,
    lapses: card.lapses,
    state: card.state as CardState,
    last_review: card.last_review ? toIso(card.last_review) : null,
  }
}

export function newCard(topicId: string, moduleSlug: string, now: Date = new Date()): InterviewCardWrite {
  return fromFsrsCard(createEmptyCard(now), topicId, moduleSlug)
}

// ============================================
// SCHEDULING
// ============================================

export interface RatingPreview {
  rating: ReviewRating
  label: string
  hint: string
  /** ISO timestamp this rating would schedule the card for. */
  due: string
  scheduled_days: number
}

/** What each of the four buttons would do, shown under the card before rating. */
export function previewRatings(
  row: InterviewCard | null,
  topicId: string,
  moduleSlug: string,
  now: Date = new Date()
): RatingPreview[] {
  const card = toFsrsCard(row ?? { ...newCard(topicId, moduleSlug, now) })
  const preview = scheduler.repeat(card, now)

  return RATINGS.map((rating) => {
    const item = preview[rating as Grade]
    return {
      rating,
      label: RATING_LABELS[rating],
      hint: RATING_HINTS[rating],
      due: toIso(item.card.due),
      scheduled_days: item.card.scheduled_days,
    }
  })
}

export interface ApplyRatingResult {
  card: InterviewCardWrite
  log: InterviewReviewLogWrite
  xp: number
}

/**
 * Applies a rating and returns the next card state plus the log entry.
 *
 * The log records the card as it was *before* the review. That is what makes the
 * history replayable: given the logs alone every card can be rebuilt, so a
 * corrupted or lost card row is recoverable rather than a silent loss of
 * learning history.
 */
export function applyRating(
  row: InterviewCard | null,
  options: {
    topicId: string
    moduleSlug: string
    rating: ReviewRating
    now?: Date
    durationMs?: number
    source?: ReviewSource
  }
): ApplyRatingResult {
  const now = options.now ?? new Date()
  const previous = row ?? { ...newCard(options.topicId, options.moduleSlug, now) }
  const result = scheduler.next(toFsrsCard(previous), now, options.rating as Grade)

  return {
    card: fromFsrsCard(result.card, options.topicId, options.moduleSlug),
    log: {
      topic_id: options.topicId,
      module_slug: options.moduleSlug,
      rating: options.rating,
      reviewed_at: toIso(now),
      state: previous.state,
      due: previous.due,
      stability: previous.stability,
      difficulty: previous.difficulty,
      elapsed_days: previous.elapsed_days,
      scheduled_days: previous.scheduled_days,
      duration_ms: clampDuration(options.durationMs ?? 0),
      source: options.source ?? 'review',
    },
    xp: REVIEW_XP[options.rating],
  }
}

/** A tab left open overnight should not log an eight-hour "review". */
function clampDuration(durationMs: number): number {
  if (!Number.isFinite(durationMs) || durationMs < 0) return 0
  return Math.min(Math.round(durationMs), 10 * 60_000)
}

export function isDue(card: Pick<InterviewCard, 'due'>, now: Date = new Date()): boolean {
  return new Date(card.due).getTime() <= now.getTime()
}

/** Retention proxy for analytics: share of reviews that were not "Again". */
export function recallRate(logs: Array<Pick<InterviewReviewLogWrite, 'rating'>>): number | null {
  if (logs.length === 0) return null
  const passed = logs.filter((log) => log.rating !== Rating.Again).length
  return passed / logs.length
}

export { Rating, State }
