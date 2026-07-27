/**
 * Interview Prep Mock Start API Route
 * POST /api/my-roadmap/mock/start - pick the questions for a round
 *
 * POST rather than GET because the config is a body, not an addressable
 * resource, and because the response must never be cached: two rounds with the
 * same config should not return the same questions.
 */

export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { validateAuth } from '@/lib/middleware/auth'
import { rateLimit, getRateLimitHeaders } from '@/lib/middleware/rate-limit'
import { logger, generateRequestId } from '@/lib/middleware/logging'
import { interviewPrepService } from '@/lib/services/interview-prep-service'

const startRoundSchema = z.object({
  module_slugs: z.array(z.string().min(1).max(60)).max(50).default([]),
  question_count: z.number().int().min(1).max(50).default(10),
  minutes_per_question: z.number().int().min(1).max(15).default(2),
  weak_first: z.boolean().default(true),
  exclude_mastered: z.boolean().default(true),
})

export async function POST(request: NextRequest) {
  const requestId = generateRequestId()
  let userId: string | undefined

  try {
    const rateLimitResult = await rateLimit(request, 'api')
    if (!rateLimitResult.allowed) {
      return NextResponse.json({ success: false, error: 'Too many requests' }, { status: 429, headers: getRateLimitHeaders(rateLimitResult) })
    }

    const authResult = await validateAuth(request)
    if (!authResult.success) {
      return NextResponse.json({ success: false, error: authResult.error }, { status: authResult.status || 401 })
    }

    userId = authResult.context!.userId
    logger.request(request, requestId, userId)

    const body = await request.json().catch(() => ({}))
    const parsed = startRoundSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json({ success: false, error: 'Invalid request body' }, { status: 400 })
    }

    const result = await interviewPrepService.startMockRound(userId, {
      moduleSlugs: parsed.data.module_slugs,
      questionCount: parsed.data.question_count,
      minutesPerQuestion: parsed.data.minutes_per_question,
      weakFirst: parsed.data.weak_first,
      excludeMastered: parsed.data.exclude_mastered,
    })

    if (!result.success) {
      // An empty pool is a selection the user can fix, not a server fault.
      const status = result.error === 'No topics match that selection' ? 400 : 500
      return NextResponse.json({ success: false, error: result.error }, { status })
    }

    return NextResponse.json({ success: true, data: result.data }, { headers: getRateLimitHeaders(rateLimitResult) })
  } catch (error: any) {
    logger.error('Interview prep mock start error', error)
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 })
  }
}
