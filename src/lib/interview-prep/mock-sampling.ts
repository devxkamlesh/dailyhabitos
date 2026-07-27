/**
 * Interview Prep - Mock round question selection and scoring
 *
 * Pure functions. Selection runs on the server because the weighting needs the
 * full review history, and shipping every log to the browser just to pick ten
 * questions would be wasteful and would let a client bias its own round.
 */

import type { Topic } from '@/types/content'
import type {
  InterviewCard,
  InterviewReviewLog,
  MockQuestionResult,
  ProgressStatus,
  ReviewRating,
} from '@/types/interview-prep'

export interface MockConfig {
  /** Empty means draw from the whole roadmap. */
  moduleSlugs: string[]
  questionCount: number
  minutesPerQuestion: number
  /** Weight selection toward topics you have failed or never seen. */
  weakFirst: boolean
  excludeMastered: boolean
}

export const DEFAULT_MOCK_CONFIG: MockConfig = {
  moduleSlugs: [],
  questionCount: 10,
  minutesPerQuestion: 2,
  weakFirst: true,
  excludeMastered: true,
}

export const MOCK_QUESTION_COUNTS = [5, 10, 15, 20] as const
export const MOCK_MINUTES_PER_QUESTION = [1, 2, 3, 5] as const

export interface SampleContext {
  progress: Map<string, ProgressStatus>
  cards: Map<string, InterviewCard>
  logs: InterviewReviewLog[]
}

/** Deterministic PRNG, so a seeded round is reproducible in tests. */
export function mulberry32(seed: number): () => number {
  let state = seed >>> 0
  return () => {
    state = (state + 0x6d2b79f5) >>> 0
    let t = state
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/**
 * The topics a round could draw from.
 *
 * Separate from sampling so the setup screen can show a pool size without
 * touching the random number generator.
 */
export function eligibleTopics(
  topics: Topic[],
  config: Pick<MockConfig, 'moduleSlugs' | 'excludeMastered'>,
  progress: Map<string, ProgressStatus>
): Topic[] {
  const moduleFilter = config.moduleSlugs.length ? new Set(config.moduleSlugs) : null

  return topics.filter((topic) => {
    if (moduleFilter && !moduleFilter.has(topic.moduleSlug)) return false
    if (config.excludeMastered && progress.get(topic.id) === 'mastered') return false
    return true
  })
}

/**
 * Picks the question set for a round.
 *
 * Weighted sampling without replacement rather than a plain shuffle, so the
 * round leans on material you are genuinely shaky on while staying varied enough
 * that the order cannot be memorised.
 */
export function sampleQuestions(
  topics: Topic[],
  config: MockConfig,
  context: SampleContext,
  random: () => number = Math.random,
  now: Date = new Date()
): Topic[] {
  const againByTopic = new Map<string, number>()
  const seenTopics = new Set<string>()

  for (const log of context.logs) {
    seenTopics.add(log.topic_id)
    if (log.rating === 1) againByTopic.set(log.topic_id, (againByTopic.get(log.topic_id) ?? 0) + 1)
  }

  const weighted = eligibleTopics(topics, config, context.progress).map((topic) => ({
    topic,
    weight: config.weakFirst ? weightOf(topic, context, againByTopic, seenTopics, now) : 1,
  }))

  const picked: Topic[] = []
  const count = Math.min(config.questionCount, weighted.length)

  for (let i = 0; i < count; i += 1) {
    const total = weighted.reduce((sum, entry) => sum + entry.weight, 0)
    if (total <= 0) break

    let threshold = random() * total
    let chosen = weighted.length - 1

    for (let j = 0; j < weighted.length; j += 1) {
      threshold -= weighted[j].weight
      if (threshold <= 0) {
        chosen = j
        break
      }
    }

    picked.push(weighted[chosen].topic)
    weighted.splice(chosen, 1)
  }

  return picked
}

function weightOf(
  topic: Topic,
  context: SampleContext,
  againByTopic: Map<string, number>,
  seenTopics: Set<string>,
  now: Date
): number {
  let weight = 1

  const status = context.progress.get(topic.id) ?? 'not_started'
  if (status === 'not_started') weight += 1
  if (status === 'learning') weight += 1.5
  if (status === 'confident') weight += 0.5

  // Repeated failures are the strongest signal by far.
  weight += (againByTopic.get(topic.id) ?? 0) * 1.5

  // Never-tested topics deserve a look, but not as much as known weak spots.
  if (!seenTopics.has(topic.id)) weight += 0.75

  const card = context.cards.get(topic.id)
  if (card && new Date(card.due).getTime() <= now.getTime()) weight += 1
  if (topic.difficulty === 'advanced') weight += 0.25

  return weight
}

// ============================================
// SCORING
// ============================================

export const SELF_SCORES = [
  { value: 0, label: 'Blank', hint: 'Could not answer' },
  { value: 1, label: 'Shaky', hint: 'Partial, missed the point' },
  { value: 2, label: 'Decent', hint: 'Correct, thin on detail' },
  { value: 3, label: 'Solid', hint: 'Correct and complete' },
] as const

/** A self-score of 0-3 maps directly onto the four FSRS grades. */
export function scoreToRating(score: number): ReviewRating {
  return Math.min(4, Math.max(1, score + 1)) as ReviewRating
}

/** Percentage of the achievable maximum, ignoring unanswered questions. */
export function scoreRun(questions: MockQuestionResult[]): number {
  const answered = questions.filter((question) => question.score !== null)
  if (answered.length === 0) return 0

  const total = answered.reduce((sum, question) => sum + (question.score ?? 0), 0)
  return Math.round((total / (answered.length * 3)) * 100)
}

export interface ModuleBreakdown {
  module_slug: string
  asked: number
  scored: number
  percent: number
}

/** Per-module result for the report, weakest first. */
export function breakdownByModule(
  questions: MockQuestionResult[],
  moduleOf: (topicId: string) => string
): ModuleBreakdown[] {
  const byModule = new Map<string, { asked: number; scored: number }>()

  for (const question of questions) {
    const slug = moduleOf(question.topic_id)
    const entry = byModule.get(slug) ?? { asked: 0, scored: 0 }
    entry.asked += 1
    entry.scored += question.score ?? 0
    byModule.set(slug, entry)
  }

  return Array.from(byModule, ([module_slug, entry]) => ({
    module_slug,
    asked: entry.asked,
    scored: entry.scored,
    percent: Math.round((entry.scored / (entry.asked * 3)) * 100),
  })).sort((a, b) => a.percent - b.percent)
}
