/**
 * Habit Streak API Route
 * GET /api/habits/streak - Get user's streak information
 */

export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from 'next/server'
import { validateAuth } from '@/lib/middleware/auth'
import { rateLimit, getRateLimitHeaders } from '@/lib/middleware/rate-limit'
import { logger, generateRequestId } from '@/lib/middleware/logging'
import { habitService } from '@/lib/services/habit-service'

/**
 * GET /api/habits/streak - Get streak information
 */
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

    const result = await habitService.getStreak(userId)

    if (!result.success) {
      logger.error('Failed to fetch streak', result.error, { userId })
      return NextResponse.json(
        { success: false, error: result.error },
        { status: 500 }
      )
    }

    const duration = Date.now() - startTime
    logger.response(requestId, 200, duration, userId)

    return NextResponse.json(
      { success: true, data: result.data },
      { headers: getRateLimitHeaders(rateLimitResult) }
    )
  } catch (error) {
    logger.error('Streak GET error', error)
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    )
  }
}
