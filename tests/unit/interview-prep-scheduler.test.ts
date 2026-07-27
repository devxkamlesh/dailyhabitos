import { describe, expect, it } from '@jest/globals'
import { getModule } from '@/content'
import {
  applyRating,
  fromFsrsCard,
  isDue,
  newCard,
  previewRatings,
  recallRate,
  toFsrsCard,
} from '@/lib/interview-prep/scheduler'
import {
  buildReviewQueue,
  moduleReadiness,
  overallReadiness,
  summariseDeck,
  weakTopics,
} from '@/lib/interview-prep/queue'
import type {
  InterviewCard,
  InterviewReviewLog,
  ProgressStatus,
} from '@/types/interview-prep'

const TOPIC = 'javascript/closure'
const MODULE = 'javascript'
const NOW = new Date('2026-03-01T10:00:00.000Z')
const DAY = 86_400_000

function card(topicId: string, due: Date, overrides: Partial<InterviewCard> = {}): InterviewCard {
  return {
    id: `card-${topicId}`,
    user_id: 'user-1',
    topic_id: topicId,
    module_slug: topicId.split('/')[0],
    due: due.toISOString(),
    stability: 2,
    difficulty: 5,
    elapsed_days: 1,
    scheduled_days: 1,
    learning_steps: 0,
    reps: 2,
    lapses: 0,
    state: 2,
    last_review: new Date(due.getTime() - DAY).toISOString(),
    created_at: NOW.toISOString(),
    updated_at: NOW.toISOString(),
    ...overrides,
  }
}

function log(topicId: string, rating: 1 | 2 | 3 | 4, seed: number): InterviewReviewLog {
  return {
    id: `log-${seed}`,
    user_id: 'user-1',
    topic_id: topicId,
    module_slug: topicId.split('/')[0],
    rating,
    reviewed_at: new Date(NOW.getTime() + seed * 1000).toISOString(),
    state: 2,
    due: NOW.toISOString(),
    stability: 2,
    difficulty: 5,
    elapsed_days: 1,
    scheduled_days: 1,
    duration_ms: 1000,
    source: 'review',
    xp_earned: 2,
    created_at: NOW.toISOString(),
  }
}

describe('interview prep scheduler', () => {
  it('starts a topic as a new card that is immediately due', () => {
    const fresh = newCard(TOPIC, MODULE, NOW)
    expect(fresh.state).toBe(0)
    expect(fresh.reps).toBe(0)
    expect(fresh.lapses).toBe(0)
    expect(fresh.last_review).toBeNull()
    expect(isDue(fresh, NOW)).toBe(true)
  })

  it('round-trips between the stored row and the ts-fsrs card', () => {
    const fresh = newCard(TOPIC, MODULE, NOW)
    expect(fromFsrsCard(toFsrsCard(fresh), TOPIC, MODULE)).toEqual(fresh)
  })

  it('schedules Easy further out than Again', () => {
    const previews = previewRatings(null, TOPIC, MODULE, NOW)
    expect(previews.map((p) => p.label)).toEqual(['Again', 'Hard', 'Good', 'Easy'])
    expect(new Date(previews[3].due).getTime()).toBeGreaterThan(new Date(previews[0].due).getTime())
  })

  it('increments reps and logs the pre-review state', () => {
    const first = applyRating(null, { topicId: TOPIC, moduleSlug: MODULE, rating: 3, now: NOW })
    expect(first.card.reps).toBe(1)
    expect(first.log.state).toBe(0)
    expect(first.log.reviewed_at).toBe(NOW.toISOString())

    const stored = card(TOPIC, new Date(first.card.due), {
      state: first.card.state,
      reps: first.card.reps,
      stability: first.card.stability,
      difficulty: first.card.difficulty,
    })
    const second = applyRating(stored, {
      topicId: TOPIC,
      moduleSlug: MODULE,
      rating: 3,
      now: new Date(NOW.getTime() + 5 * DAY),
    })

    expect(second.card.reps).toBe(stored.reps + 1)
    // The log must describe the card as it was before this review.
    expect(second.log.due).toBe(stored.due)
    expect(second.log.state).toBe(stored.state)
  })

  it('counts a lapse when a learned card is failed', () => {
    const learned = card(TOPIC, new Date(NOW.getTime() - DAY), { state: 2, reps: 5, lapses: 0 })
    const failed = applyRating(learned, {
      topicId: TOPIC,
      moduleSlug: MODULE,
      rating: 1,
      now: NOW,
    })
    expect(failed.card.lapses).toBe(1)
  })

  it('awards XP for every honest rating, including a failed recall', () => {
    for (const rating of [1, 2, 3, 4] as const) {
      const result = applyRating(null, { topicId: TOPIC, moduleSlug: MODULE, rating, now: NOW })
      expect(result.xp).toBeGreaterThan(0)
    }
  })

  it('clamps an implausible review duration', () => {
    // A tab left open overnight must not log an eight-hour review.
    const { log: entry } = applyRating(null, {
      topicId: TOPIC,
      moduleSlug: MODULE,
      rating: 3,
      now: NOW,
      durationMs: 8 * 60 * 60 * 1000,
    })
    expect(entry.duration_ms).toBe(10 * 60_000)

    const negative = applyRating(null, {
      topicId: TOPIC,
      moduleSlug: MODULE,
      rating: 3,
      now: NOW,
      durationMs: -5,
    })
    expect(negative.log.duration_ms).toBe(0)
  })

  it('carries the source onto the log so mock answers are distinguishable', () => {
    const { log: entry } = applyRating(null, {
      topicId: TOPIC,
      moduleSlug: MODULE,
      rating: 2,
      now: NOW,
      source: 'mock',
    })
    expect(entry.source).toBe('mock')
  })

  it('computes recall as the share of non-Again ratings', () => {
    expect(recallRate([])).toBeNull()
    expect(recallRate([{ rating: 3 }, { rating: 3 }, { rating: 1 }, { rating: 4 }])).toBeCloseTo(0.75)
  })
})

describe('interview prep queue', () => {
  const js = getModule('javascript')!
  const react = getModule('react')!
  const topics = [...js.topics, ...react.topics]

  it('puts the most overdue card first', () => {
    const cards = new Map<string, InterviewCard>([
      [js.topics[0].id, card(js.topics[0].id, new Date(NOW.getTime() - DAY))],
      [js.topics[1].id, card(js.topics[1].id, new Date(NOW.getTime() - 10 * DAY))],
      [js.topics[2].id, card(js.topics[2].id, new Date(NOW.getTime() - 3 * DAY))],
    ])

    const queue = buildReviewQueue(topics, cards, { now: NOW, includeNew: false })

    expect(queue.map((entry) => entry.topic.id)).toEqual([
      js.topics[1].id,
      js.topics[2].id,
      js.topics[0].id,
    ])
    expect(queue[0].overdue_days).toBe(10)
  })

  it('excludes cards that are not due yet', () => {
    const cards = new Map([[js.topics[0].id, card(js.topics[0].id, new Date(NOW.getTime() + DAY))]])
    expect(buildReviewQueue(topics, cards, { now: NOW, includeNew: false })).toHaveLength(0)
  })

  it('tops up with new topics in roadmap order, capped by newLimit', () => {
    const queue = buildReviewQueue(topics, new Map(), { now: NOW, limit: 20, newLimit: 3 })
    expect(queue).toHaveLength(3)
    expect(queue.every((entry) => entry.reason === 'new')).toBe(true)
    expect(queue.map((entry) => entry.topic.id)).toEqual(js.topics.slice(0, 3).map((t) => t.id))
  })

  it('never exceeds the session limit', () => {
    const cards = new Map(
      topics.slice(0, 12).map((t) => [t.id, card(t.id, new Date(NOW.getTime() - DAY))])
    )
    expect(buildReviewQueue(topics, cards, { now: NOW, limit: 5, newLimit: 5 })).toHaveLength(5)
  })

  it('restricts the queue to selected modules', () => {
    const queue = buildReviewQueue(topics, new Map(), {
      now: NOW,
      moduleSlugs: ['react'],
      newLimit: 4,
    })
    expect(queue).toHaveLength(4)
    expect(queue.every((entry) => entry.topic.moduleSlug === 'react')).toBe(true)
  })

  it('splits the deck into never-seen, due and scheduled', () => {
    const cards = new Map<string, InterviewCard>([
      [js.topics[0].id, card(js.topics[0].id, new Date(NOW.getTime() - DAY))],
      [js.topics[1].id, card(js.topics[1].id, new Date(NOW.getTime() + 2 * DAY))],
      [js.topics[2].id, card(js.topics[2].id, new Date(NOW.getTime() + 30 * DAY))],
    ])

    const summary = summariseDeck(js.topics, cards, NOW)
    expect(summary.total).toBe(js.topicCount)
    expect(summary.due_now).toBe(1)
    expect(summary.scheduled).toBe(2)
    expect(summary.due_this_week).toBe(1)
    expect(summary.never_seen).toBe(js.topicCount - 3)
  })
})

describe('interview prep readiness', () => {
  const ts = getModule('typescript')!

  it('weights the four states rather than counting anything touched as done', () => {
    const progress = new Map<string, ProgressStatus>([
      [ts.topics[0].id, 'mastered'],
      [ts.topics[1].id, 'confident'],
      [ts.topics[2].id, 'learning'],
    ])

    const [row] = moduleReadiness(progress, new Map(), [], NOW, [ts])

    expect(row.counts).toEqual({
      not_started: ts.topicCount - 3,
      learning: 1,
      confident: 1,
      mastered: 1,
    })
    expect(row.started).toBe(3)
    expect(row.readiness).toBe(Math.round(((1 + 0.7 + 0.34) / ts.topicCount) * 100))
  })

  it('counts a module topic as due only once its due date has passed', () => {
    const cards = new Map<string, InterviewCard>([
      [ts.topics[0].id, card(ts.topics[0].id, new Date(NOW.getTime() - DAY))],
      [ts.topics[1].id, card(ts.topics[1].id, new Date(NOW.getTime() + DAY))],
    ])
    const [row] = moduleReadiness(new Map(), cards, [], NOW, [ts])
    expect(row.due_count).toBe(1)
  })

  it('attributes reviews to the right module', () => {
    const rows = moduleReadiness(new Map(), new Map(), [
      log('react/jsx', 3, 1),
      log('react/props', 3, 2),
      log('css/flexbox', 3, 3),
    ], NOW)

    expect(rows.find((r) => r.module_slug === 'react')!.reviews).toBe(2)
    expect(rows.find((r) => r.module_slug === 'css')!.reviews).toBe(1)
    expect(rows.find((r) => r.module_slug === 'javascript')!.reviews).toBe(0)
  })

  it('rolls modules up into an overall score', () => {
    const rows = moduleReadiness(new Map(), new Map(), [], NOW)
    const overall = overallReadiness(rows)
    expect(overall.readiness).toBe(0)
    expect(overall.started).toBe(0)
    expect(overall.topic_count).toBeGreaterThanOrEqual(200)
  })

  it('ranks weak topics by recall and ignores ones never reviewed', () => {
    const js = getModule('javascript')!
    const strong = js.topics[0]
    const weak = js.topics[1]

    const logs = [
      ...Array.from({ length: 4 }, (_, i) => log(strong.id, 3, i)),
      ...Array.from({ length: 3 }, (_, i) => log(weak.id, 1, i + 10)),
      log(weak.id, 3, 20),
    ]

    const result = weakTopics(js.topics, logs, new Map())

    expect(result).toHaveLength(2)
    expect(result[0].topic.id).toBe(weak.id)
    expect(result[0].again_count).toBe(3)
    expect(result[0].recall).toBeCloseTo(0.25)
  })
})
