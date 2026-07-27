/**
 * Interview Prep - Review Queue & Readiness
 *
 * Pure selectors over static content plus the user's rows. No Supabase, no
 * fetching: the service loads rows, these functions decide what they mean, and
 * the same code can run on the server or in the browser.
 */

import { roadmap, type RoadmapModule, type Topic } from '@/content'
import {
  PROGRESS_WEIGHT,
  type InterviewCard,
  type InterviewReviewLog,
  type ModuleReadiness,
  type ProgressStatus,
} from '@/types/interview-prep'

const MS_PER_DAY = 86_400_000

// ============================================
// REVIEW QUEUE
// ============================================

export interface QueueOptions {
  now?: Date
  /** Total cards in the session. */
  limit?: number
  /** Cap on unseen topics, so a session stays mostly recall rather than first exposure. */
  newLimit?: number
  moduleSlugs?: string[]
  includeNew?: boolean
}

export interface QueueEntry {
  topic: Topic
  card: InterviewCard | null
  reason: 'due' | 'new'
  overdue_days: number
}

/**
 * Builds a review session: most overdue first, then unseen topics in roadmap order.
 *
 * Overdue-first is the part that matters. FSRS assumes you review near the due
 * date, so letting a two-week-late card queue behind fresh material is exactly
 * how a deck turns into a backlog people abandon.
 */
export function buildReviewQueue(
  topics: Topic[],
  cards: Map<string, InterviewCard>,
  options: QueueOptions = {}
): QueueEntry[] {
  const now = options.now ?? new Date()
  const nowMs = now.getTime()
  const limit = options.limit ?? 30
  const newLimit = options.newLimit ?? 10
  const includeNew = options.includeNew ?? true
  const moduleFilter = options.moduleSlugs?.length ? new Set(options.moduleSlugs) : null

  const candidates = moduleFilter
    ? topics.filter((topic) => moduleFilter.has(topic.moduleSlug))
    : topics

  const due: QueueEntry[] = []
  const fresh: QueueEntry[] = []

  for (const topic of candidates) {
    const card = cards.get(topic.id)

    if (!card) {
      fresh.push({ topic, card: null, reason: 'new', overdue_days: 0 })
      continue
    }

    const dueMs = new Date(card.due).getTime()
    if (dueMs <= nowMs) {
      due.push({
        topic,
        card,
        reason: 'due',
        overdue_days: Math.max(0, Math.floor((nowMs - dueMs) / MS_PER_DAY)),
      })
    }
  }

  due.sort((a, b) => new Date(a.card!.due).getTime() - new Date(b.card!.due).getTime())

  const queue = due.slice(0, limit)
  if (includeNew && queue.length < limit) {
    queue.push(...fresh.slice(0, Math.min(limit - queue.length, newLimit)))
  }

  return queue
}

export interface DeckSummary {
  total: number
  never_seen: number
  due_now: number
  scheduled: number
  /** Due within the next seven days, excluding what is already due. */
  due_this_week: number
}

export function summariseDeck(
  topics: Topic[],
  cards: Map<string, InterviewCard>,
  now: Date = new Date()
): DeckSummary {
  const nowMs = now.getTime()
  const weekAhead = nowMs + 7 * MS_PER_DAY

  let neverSeen = 0
  let dueNow = 0
  let scheduled = 0
  let dueThisWeek = 0

  for (const topic of topics) {
    const card = cards.get(topic.id)
    if (!card) {
      neverSeen += 1
      continue
    }

    const dueMs = new Date(card.due).getTime()
    if (dueMs <= nowMs) {
      dueNow += 1
    } else {
      scheduled += 1
      if (dueMs <= weekAhead) dueThisWeek += 1
    }
  }

  return {
    total: topics.length,
    never_seen: neverSeen,
    due_now: dueNow,
    scheduled,
    due_this_week: dueThisWeek,
  }
}

// ============================================
// READINESS
// ============================================

function emptyCounts(): Record<ProgressStatus, number> {
  return { not_started: 0, learning: 0, confident: 0, mastered: 0 }
}

function readinessOf(counts: Record<ProgressStatus, number>, topicCount: number): number {
  if (topicCount === 0) return 0
  const weighted =
    counts.learning * PROGRESS_WEIGHT.learning +
    counts.confident * PROGRESS_WEIGHT.confident +
    counts.mastered * PROGRESS_WEIGHT.mastered
  return Math.round((weighted / topicCount) * 100)
}

export function moduleReadiness(
  progress: Map<string, ProgressStatus>,
  cards: Map<string, InterviewCard>,
  logs: InterviewReviewLog[],
  now: Date = new Date(),
  modules: RoadmapModule[] = roadmap
): ModuleReadiness[] {
  const nowMs = now.getTime()

  const reviewsByModule = new Map<string, number>()
  for (const log of logs) {
    reviewsByModule.set(log.module_slug, (reviewsByModule.get(log.module_slug) ?? 0) + 1)
  }

  return modules.map((mod) => {
    const counts = emptyCounts()
    let dueCount = 0

    for (const topic of mod.topics) {
      counts[progress.get(topic.id) ?? 'not_started'] += 1
      const card = cards.get(topic.id)
      if (card && new Date(card.due).getTime() <= nowMs) dueCount += 1
    }

    return {
      module_slug: mod.slug,
      title: mod.title,
      badge: mod.badge,
      order: mod.order,
      topic_count: mod.topicCount,
      counts,
      readiness: readinessOf(counts, mod.topicCount),
      started: mod.topicCount - counts.not_started,
      due_count: dueCount,
      reviews: reviewsByModule.get(mod.slug) ?? 0,
    }
  })
}

export function overallReadiness(modules: ModuleReadiness[]): {
  readiness: number
  topic_count: number
  started: number
  counts: Record<ProgressStatus, number>
} {
  const counts = emptyCounts()
  let topicCount = 0

  for (const mod of modules) {
    topicCount += mod.topic_count
    for (const status of Object.keys(counts) as ProgressStatus[]) {
      counts[status] += mod.counts[status]
    }
  }

  return {
    readiness: readinessOf(counts, topicCount),
    topic_count: topicCount,
    started: topicCount - counts.not_started,
    counts,
  }
}

export interface WeakTopic {
  topic: Topic
  again_count: number
  reviews: number
  /** Lower is weaker. */
  recall: number
  lapses: number
}

/**
 * Ranks topics worth revisiting: worst recall first.
 *
 * Topics never reviewed are excluded on purpose. "Unknown" is not the same as
 * "weak", and mixing the two buries the handful of topics you actually keep
 * failing under three hundred you have not opened.
 */
export function weakTopics(
  topics: Topic[],
  logs: InterviewReviewLog[],
  cards: Map<string, InterviewCard>,
  limit = 10
): WeakTopic[] {
  const byTopic = new Map<string, { again: number; total: number }>()

  for (const log of logs) {
    const entry = byTopic.get(log.topic_id) ?? { again: 0, total: 0 }
    entry.total += 1
    if (log.rating === 1) entry.again += 1
    byTopic.set(log.topic_id, entry)
  }

  const topicById = new Map(topics.map((topic) => [topic.id, topic]))
  const result: WeakTopic[] = []

  for (const [topicId, entry] of byTopic) {
    const topic = topicById.get(topicId)
    if (!topic) continue

    result.push({
      topic,
      again_count: entry.again,
      reviews: entry.total,
      recall: (entry.total - entry.again) / entry.total,
      lapses: cards.get(topicId)?.lapses ?? 0,
    })
  }

  return result
    .sort((a, b) => a.recall - b.recall || b.again_count - a.again_count)
    .slice(0, limit)
}
