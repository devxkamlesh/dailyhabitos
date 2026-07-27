'use client'

/**
 * Interview Prep hooks
 *
 * Same shape as the other data hooks in this folder: local state, an explicit
 * refetch, and mutations that go through `api` rather than Supabase.
 */

import { useCallback, useEffect, useState } from 'react'
import { api } from '@/lib/api/client'
import type { Topic } from '@/types/content'
import type {
  InterviewCard,
  InterviewMockRun,
  InterviewPrepOverview,
  MockQuestionResult,
  ProgressStatus,
  ReviewRating,
  TopicWithState,
} from '@/types/interview-prep'

interface RoadmapSummaryItem {
  slug: string
  title: string
  summary: string
  badge: string
  track: string
  order: number
  topic_count: number
  answered_count: number
  minutes: number
}

export interface QueueItem {
  topic: Topic
  card: InterviewCard | null
  reason: 'due' | 'new'
  overdue_days: number
}

// ============================================
// OVERVIEW
// ============================================

export function useInterviewPrepOverview(initial?: InterviewPrepOverview & { roadmap: RoadmapSummaryItem[] }) {
  const [data, setData] = useState<(InterviewPrepOverview & { roadmap: RoadmapSummaryItem[] }) | null>(
    initial ?? null
  )
  const [loading, setLoading] = useState(!initial)
  const [error, setError] = useState<string | null>(null)

  const refetch = useCallback(async () => {
    setLoading(true)
    const response = await api.interviewPrep.getOverview()
    if (response.success && response.data) {
      setData(response.data)
      setError(null)
    } else {
      setError(response.error ?? 'Failed to load your roadmap')
    }
    setLoading(false)
  }, [])

  useEffect(() => {
    if (!initial) void refetch()
  }, [initial, refetch])

  return { data, loading, error, refetch }
}

// ============================================
// MODULE TOPICS
// ============================================

export function useInterviewModule(slug: string, initial?: TopicWithState[]) {
  const [topics, setTopics] = useState<TopicWithState[]>(initial ?? [])
  const [loading, setLoading] = useState(!initial)
  const [error, setError] = useState<string | null>(null)

  const refetch = useCallback(async () => {
    setLoading(true)
    const response = await api.interviewPrep.getModule(slug)
    if (response.success && response.data) {
      setTopics(response.data)
      setError(null)
    } else {
      setError(response.error ?? 'Failed to load module')
    }
    setLoading(false)
  }, [slug])

  useEffect(() => {
    if (!initial) void refetch()
  }, [initial, refetch])

  /**
   * Optimistic status change.
   *
   * The control is clicked hundreds of times across 300 topics, so waiting on a
   * round trip per click would make the list feel broken. The previous value is
   * restored if the request fails.
   */
  const setStatus = useCallback(
    async (topicId: string, status: ProgressStatus) => {
      let previous: ProgressStatus | undefined

      setTopics((current) =>
        current.map((entry) => {
          if (entry.topic.id !== topicId) return entry
          previous = entry.status
          return { ...entry, status }
        })
      )

      const response = await api.interviewPrep.setStatus(topicId, status)

      if (!response.success) {
        setError(response.error ?? 'Failed to save status')
        if (previous !== undefined) {
          setTopics((current) =>
            current.map((entry) =>
              entry.topic.id === topicId ? { ...entry, status: previous! } : entry
            )
          )
        }
      }

      return response.success
    },
    []
  )

  return { topics, loading, error, refetch, setStatus }
}

// ============================================
// REVIEW SESSION
// ============================================

export function useReviewQueue(options?: { module?: string; limit?: number }) {
  const [queue, setQueue] = useState<QueueItem[] | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const moduleSlug = options?.module
  const limit = options?.limit

  const load = useCallback(async () => {
    setLoading(true)
    const response = await api.interviewPrep.getReviewQueue({ module: moduleSlug, limit })
    if (response.success && response.data) {
      setQueue(response.data)
      setError(null)
    } else {
      setError(response.error ?? 'Failed to load review queue')
      setQueue([])
    }
    setLoading(false)
  }, [moduleSlug, limit])

  useEffect(() => {
    void load()
  }, [load])

  const submit = useCallback(
    async (topicId: string, rating: ReviewRating, durationMs?: number, source?: 'review' | 'mock') => {
      const response = await api.interviewPrep.submitReview({ topicId, rating, durationMs, source })
      if (!response.success) {
        setError(response.error ?? 'Failed to save review')
        return null
      }
      return response.data ?? null
    },
    []
  )

  return { queue, loading, error, reload: load, submit }
}

// ============================================
// MOCK RUNS
// ============================================

export function useMockRuns(limit = 10) {
  const [runs, setRuns] = useState<InterviewMockRun[]>([])
  const [loading, setLoading] = useState(true)

  const refetch = useCallback(async () => {
    setLoading(true)
    const response = await api.interviewPrep.getMockRuns(limit)
    if (response.success && response.data) setRuns(response.data)
    setLoading(false)
  }, [limit])

  useEffect(() => {
    void refetch()
  }, [refetch])

  const save = useCallback(
    async (data: {
      startedAt: string
      endedAt: string
      moduleSlugs: string[]
      budgetMs: number
      questions: MockQuestionResult[]
      abandoned: boolean
    }) => {
      const response = await api.interviewPrep.saveMockRun(data)
      if (response.success) await refetch()
      return response.success
    },
    [refetch]
  )

  return { runs, loading, refetch, save }
}
