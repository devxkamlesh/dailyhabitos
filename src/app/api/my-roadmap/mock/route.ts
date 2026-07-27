/**
 * Interview Prep Mock API Route
 * GET  /api/my-roadmap/mock - recent rounds
 * POST /api/my-roadmap/mock - store a finished round
 */

export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { validateAuth } from '@/lib/middleware/auth'
import { rateLimit, getRateLimitHeaders } from '@/lib/middleware/rate-limit'
import { logger, generateRequestId } from '@/lib/middleware/logging'
import { interviewPrepService } from '@/lib/services/interview-prep-service'

const saveMockRunSchema = z.object({
  started_at: z.string().datetime(),
  ended_at: z.string().datetime(),
  module_slugs: z.array(z.string().min(1).max(60)).max(50),
  budget_ms: z.number().int().min(0),
  questions: z
    .array(
      z.object({
        topic_id: z.string().min(1).max(120),
        // 0 blank, 1 shaky, 2 decent, 3 solid. Null when the round ran out of time.
        score: z.number().int().min(0).max(3).nullable(),
        duration_ms: z.number().int().min(0).max(600000),
      })
    )
    .max(200),
  abandoned: z.boolean(),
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

    const limit = Number(request.nextUrl.searchParams.get('limit') ?? 10)
    const result = await interviewPrepService.listMockRuns(
      userId,
      Number.isFinite(limit) ? Math.min(Math.max(limit, 1), 50) : 10
    )

    if (!result.success) {
      logger.error('Failed to list mock runs', result.error, { userId })
      return NextResponse.json({ success: false, error: result.error }, { status: 500 })
    }

    return NextResponse.json({ success: true, data: result.data }, { headers: getRateLimitHeaders(rateLimitResult) })
  } catch (error: any) {
    logger.error('Interview prep mock GET error', error)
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
    const parsed = saveMockRunSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json({ success: false, error: 'Invalid request body' }, { status: 400 })
    }

    const result = await interviewPrepService.saveMockRun(userId, {
      startedAt: parsed.data.started_at,
      endedAt: parsed.data.ended_at,
      moduleSlugs: parsed.data.module_slugs,
      budgetMs: parsed.data.budget_ms,
      questions: parsed.data.questions,
      abandoned: parsed.data.abandoned,
    })

    if (!result.success) {
      return NextResponse.json({ success: false, error: result.error }, { status: 500 })
    }

    return NextResponse.json({ success: true, data: result.data }, { status: 201, headers: getRateLimitHeaders(rateLimitResult) })
  } catch (error: any) {
    logger.error('Interview prep mock POST error', error)
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 })
  }
}
