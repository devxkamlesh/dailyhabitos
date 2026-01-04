/**
 * Plan Usage API Route
 * GET /api/plans/usage - Get current user's plan usage and limits
 */

export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from 'next/server'
import { validateAuth } from '@/lib/middleware/auth'
import { getPlanUsage } from '@/lib/middleware/plan-check'
import { rateLimit, getRateLimitHeaders } from '@/lib/middleware/rate-limit'
import { logger, generateRequestId } from '@/lib/middleware/logging'

export async function GET(request: NextRequest) {
  const requestId = generateRequestId()
  const startTime = Date.now()

  try {
    const rateLimitResult = await rateLimit(request, 'api')
    if (!rateLimitResult.allowed) {
      return NextResponse.json(
        { success: false, error: 'Too many requests' },
        { status: 429, headers: getRateLimitHeaders(rateLimitResult) }
      )
    }

    const authResult = await validateAuth(request)
    if (!authResult.success) {
      return NextResponse.json(
        { success: false, error: authResult.error },
        { status: authResult.status || 401 }
      )
    }

    const { userId } = authResult.context!
    logger.request(request, requestId, userId)

    const usage = await getPlanUsage(userId)

    const duration = Date.now() - startTime
    logger.response(requestId, 200, duration, userId)

    return NextResponse.json(
      { success: true, data: usage },
      { headers: getRateLimitHeaders(rateLimitResult) }
    )
  } catch (error) {
    logger.error('Plan usage error', error)
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    )
  }
}

