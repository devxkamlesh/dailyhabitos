/**
 * Habit Reorder API Route
 * PUT /api/habits/reorder - Reorder habits by providing array of habit IDs
 */

export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from 'next/server'
import { validateAuth } from '@/lib/middleware/auth'
import { rateLimit, getRateLimitHeaders } from '@/lib/middleware/rate-limit'
import { logger, generateRequestId } from '@/lib/middleware/logging'
import { habitService } from '@/lib/services/habit-service'
import { z } from 'zod'

const reorderSchema = z.object({
  habitIds: z.array(z.string().uuid()).min(1),
})

export async function PUT(request: NextRequest) {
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

    const body = await request.json()
    const validation = reorderSchema.safeParse(body)
    
    if (!validation.success) {
      return NextResponse.json(
        { success: false, error: 'Invalid habit IDs array' },
        { status: 400 }
      )
    }

    const result = await habitService.reorder(userId, validation.data.habitIds)

    if (!result.success) {
      return NextResponse.json(
        { success: false, error: result.error },
        { status: 400 }
      )
    }

    const duration = Date.now() - startTime
    logger.response(requestId, 200, duration, userId)
    logger.info('Habits reordered', { userId, count: validation.data.habitIds.length })

    return NextResponse.json(
      { success: true, message: 'Habits reordered' },
      { headers: getRateLimitHeaders(rateLimitResult) }
    )
  } catch (error) {
    logger.error('Habits reorder error', error)
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    )
  }
}

