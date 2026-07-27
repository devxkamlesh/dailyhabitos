/**
 * Interview Prep API Route
 * GET /api/my-roadmap - readiness overview + roadmap shape
 */

export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from 'next/server'
import { validateAuth } from '@/lib/middleware/auth'
import { rateLimit, getRateLimitHeaders } from '@/lib/middleware/rate-limit'
import { logger, generateRequestId } from '@/lib/middleware/logging'
import { interviewPrepService } from '@/lib/services/interview-prep-service'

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

    const result = await interviewPrepService.getOverview(userId)

    if (!result.success) {
      logger.error('Failed to fetch interview prep overview', result.error, { userId })
      return NextResponse.json({ success: false, error: result.error }, { status: 500 })
    }

    return NextResponse.json(
      { success: true, data: { ...result.data, roadmap: interviewPrepService.getRoadmapSummary() } },
      { headers: getRateLimitHeaders(rateLimitResult) }
    )
  } catch (error: any) {
    logger.error('Interview prep GET error', error)
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 })
  }
}
