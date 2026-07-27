import { describe, expect, it } from '@jest/globals'
import { getModule } from '@/content'
import {
  breakdownByModule,
  DEFAULT_MOCK_CONFIG,
  eligibleTopics,
  mulberry32,
  sampleQuestions,
  scoreRun,
  scoreToRating,
  type MockConfig,
} from '@/lib/interview-prep/mock-sampling'
import type {
  InterviewCard,
  InterviewReviewLog,
  MockQuestionResult,
  ProgressStatus,
} from '@/types/interview-prep'

const js = getModule('javascript')!
const react = getModule('react')!
const topics = [...js.topics, ...react.topics]

function config(overrides: Partial<MockConfig> = {}): MockConfig {
  return { ...DEFAULT_MOCK_CONFIG, ...overrides }
}

function emptyContext() {
  return {
    progress: new Map<string, ProgressStatus>(),
    cards: new Map<string, InterviewCard>(),
    logs: [] as InterviewReviewLog[],
  }
}

function log(topicId: string, rating: 1 | 2 | 3 | 4, seed: number): InterviewReviewLog {
  return {
    id: `log-${seed}`,
    user_id: 'user-1',
    topic_id: topicId,
    module_slug: topicId.split('/')[0],
    rating,
    reviewed_at: new Date('2026-03-01T10:00:00.000Z').toISOString(),
    state: 2,
    due: new Date('2026-03-01T10:00:00.000Z').toISOString(),
    stability: 2,
    difficulty: 5,
    elapsed_days: 1,
    scheduled_days: 1,
    duration_ms: 1000,
    source: 'review',
    xp_earned: 2,
    created_at: new Date('2026-03-01T10:00:00.000Z').toISOString(),
  }
}

describe('mock question selection', () => {
  it('returns the requested number of distinct questions', () => {
    const picked = sampleQuestions(topics, config({ questionCount: 10 }), emptyContext(), mulberry32(1))

    expect(picked).toHaveLength(10)
    expect(new Set(picked.map((topic) => topic.id)).size).toBe(10)
  })

  it('never asks for more than the pool holds', () => {
    const picked = sampleQuestions(js.topics, config({ questionCount: 999 }), emptyContext(), mulberry32(2))
    expect(picked).toHaveLength(js.topicCount)
  })

  it('restricts to the selected modules', () => {
    const picked = sampleQuestions(
      topics,
      config({ moduleSlugs: ['react'], questionCount: 8 }),
      emptyContext(),
      mulberry32(3)
    )
    expect(picked.every((topic) => topic.moduleSlug === 'react')).toBe(true)
  })

  it('excludes mastered topics when asked', () => {
    const mastered = js.topics.slice(0, 5).map((topic) => topic.id)
    const progress = new Map<string, ProgressStatus>(mastered.map((id) => [id, 'mastered']))

    const picked = sampleQuestions(
      js.topics,
      config({ questionCount: 999, excludeMastered: true }),
      { ...emptyContext(), progress },
      mulberry32(4)
    )

    expect(picked).toHaveLength(js.topicCount - 5)
    expect(picked.some((topic) => mastered.includes(topic.id))).toBe(false)
  })

  it('keeps mastered topics when the option is off', () => {
    const progress = new Map<string, ProgressStatus>([[js.topics[0].id, 'mastered']])
    const picked = sampleQuestions(
      js.topics,
      config({ questionCount: 999, excludeMastered: false }),
      { ...emptyContext(), progress },
      mulberry32(5)
    )
    expect(picked).toHaveLength(js.topicCount)
  })

  it('favours repeatedly failed topics when weakFirst is on', () => {
    const weak = js.topics[3]
    const logs = Array.from({ length: 12 }, (_, i) => log(weak.id, 1, i))

    // Small pool and a single question, so the weighting effect is measurable
    // rather than lost in sampling noise.
    const pool = js.topics.slice(0, 4)

    function hitRate(weakFirst: boolean): number {
      let hits = 0
      for (let seed = 0; seed < 100; seed += 1) {
        const picked = sampleQuestions(
          pool,
          config({ questionCount: 1, weakFirst }),
          { ...emptyContext(), logs },
          mulberry32(seed)
        )
        if (picked[0]?.id === weak.id) hits += 1
      }
      return hits
    }

    const weighted = hitRate(true)
    const uniform = hitRate(false)

    expect(weighted).toBeGreaterThan(55)
    expect(weighted).toBeGreaterThan(uniform * 2)
  })

  it('is deterministic for a given seed', () => {
    const first = sampleQuestions(topics, config(), emptyContext(), mulberry32(99))
    const second = sampleQuestions(topics, config(), emptyContext(), mulberry32(99))
    expect(first.map((topic) => topic.id)).toEqual(second.map((topic) => topic.id))
  })

  it('reports the eligible pool without touching the RNG', () => {
    const progress = new Map<string, ProgressStatus>([[js.topics[0].id, 'mastered']])
    const pool = eligibleTopics(js.topics, { moduleSlugs: [], excludeMastered: true }, progress)
    expect(pool).toHaveLength(js.topicCount - 1)
  })
})

describe('mock scoring', () => {
  it('maps self-scores onto FSRS grades', () => {
    expect(scoreToRating(0)).toBe(1)
    expect(scoreToRating(1)).toBe(2)
    expect(scoreToRating(2)).toBe(3)
    expect(scoreToRating(3)).toBe(4)
  })

  it('scores as a share of the achievable maximum, ignoring unanswered', () => {
    const questions: MockQuestionResult[] = [
      { topic_id: 'a', score: 3, duration_ms: 0 },
      { topic_id: 'b', score: 3, duration_ms: 0 },
      { topic_id: 'c', score: null, duration_ms: 0 },
    ]
    expect(scoreRun(questions)).toBe(100)

    expect(
      scoreRun([
        { topic_id: 'a', score: 0, duration_ms: 0 },
        { topic_id: 'b', score: 3, duration_ms: 0 },
      ])
    ).toBe(50)

    expect(scoreRun([{ topic_id: 'a', score: null, duration_ms: 0 }])).toBe(0)
    expect(scoreRun([])).toBe(0)
  })

  it('breaks the round down by module, weakest first', () => {
    const questions: MockQuestionResult[] = [
      { topic_id: 'javascript/closure', score: 0, duration_ms: 0 },
      { topic_id: 'javascript/scope', score: 1, duration_ms: 0 },
      { topic_id: 'react/jsx', score: 3, duration_ms: 0 },
    ]

    const breakdown = breakdownByModule(questions, (id) => id.split('/')[0])

    expect(breakdown.map((entry) => entry.module_slug)).toEqual(['javascript', 'react'])
    expect(breakdown[0].asked).toBe(2)
    expect(breakdown[0].percent).toBe(17)
    expect(breakdown[1].percent).toBe(100)
  })
})
