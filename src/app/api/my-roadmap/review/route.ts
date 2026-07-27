/**
 * Interview Prep Review API Route
 * GET  /api/my-roadmap/review - the due queue for a session
 * POST /api/my-roadmap/review - record one rating, advance the FSRS card
 */

export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { validateAuth } from '@/lib/middleware/auth'
import { rateLimit, getRateLimitHeaders } from '@/lib/middleware/rate-limit'
import { logger, generateRequestId } from '@/lib/middleware/logging'
import { interviewPrepService } from '@/lib/services/interview-prep-service'

const submitReviewSchema = z.object({
  topic_id: z.string().min(1).max(120),
  // 1 Again, 2 Hard, 3 Good, 4 Easy
  rating: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4)]),
  // Clamped again in the scheduler; bounded here so a bad client cannot post nonsense.
  duration_ms: z.number().int().min(0).max(600000).optional(),
  source: z.enum(['review', 'mock', 'manual']).optional(),
})

export async function GET(request: NextRequest) {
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

    const params = request.nextUrl.searchParams
    const limit = Number(params.get('limit') ?? 30)

    const result = await interviewPrepService.getReviewQueue(userId, {
      moduleSlug: params.get('module') ?? undefined,
      limit: Number.isFinite(limit) ? Math.min(Math.max(limit, 1), 100) : 30,
    })

    if (!result.success) {
      logger.error('Failed to build review queue', result.error, { userId })
      return NextResponse.json({ success: false, error: result.error }, { status: 500 })
    }

    return NextResponse.json({ success: true, data: result.data }, { headers: getRateLimitHeaders(rateLimitResult) })
  } catch (error: any) {
    logger.error('Interview prep review GET error', error)
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 })
  }
}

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

    const body = await request.json()
    const parsed = submitReviewSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json({ success: false, error: 'Invalid request body' }, { status: 400 })
    }

    const result = await interviewPrepService.submitReview(userId, {
      topicId: parsed.data.topic_id,
      rating: parsed.data.rating,
      durationMs: parsed.data.duration_ms,
      source: parsed.data.source,
    })

    if (!result.success) {
      const status = result.error === 'Unknown topic' ? 400 : 500
      return NextResponse.json({ success: false, error: result.error }, { status })
    }

    return NextResponse.json({ success: true, data: result.data }, { status: 201, headers: getRateLimitHeaders(rateLimitResult) })
  } catch (error: any) {
    logger.error('Interview prep review POST error', error)
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 })
  }
}
