/**
 * Journal Stats API Route
 * GET /api/journal/stats - Get journal statistics
 */

export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from 'next/server'
import { validateAuth } from '@/lib/middleware/auth'
import { rateLimit, getRateLimitHeaders } from '@/lib/middleware/rate-limit'
import { logger, generateRequestId } from '@/lib/middleware/logging'
import { journalService } from '@/lib/services/journal-service'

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

    const { searchParams } = new URL(request.url)
    const date = searchParams.get('date') || new Date().toISOString().split('T')[0]

    // Get journal stats and habit stats in parallel
    const [statsResult, habitStatsResult] = await Promise.all([
      journalService.getStats(userId),
      journalService.getHabitStatsForDate(userId, date),
    ])

    if (!statsResult.success) {
      return NextResponse.json(
        { success: false, error: statsResult.error },
        { status: 400 }
      )
    }

    const duration = Date.now() - startTime
    logger.response(requestId, 200, duration, userId)

    return NextResponse.json(
      {
        success: true,
        data: {
          ...statsResult.data,
          habits_completed_today: habitStatsResult.data?.completed || 0,
          habits_total_today: habitStatsResult.data?.total || 0,
        },
      },
      { headers: getRateLimitHeaders(rateLimitResult) }
    )
  } catch (error) {
    logger.error('Journal stats error', error)
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    )
  }
}

