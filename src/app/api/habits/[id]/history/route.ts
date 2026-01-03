/**
 * Habit History API Route
 * GET /api/habits/[id]/history - Get habit completion history
 * 
 * Query params:
 * - start_date: YYYY-MM-DD (default: 30 days ago)
 * - end_date: YYYY-MM-DD (default: today)
 */

export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from 'next/server'
import { validateAuth } from '@/lib/middleware/auth'
import { rateLimit, getRateLimitHeaders } from '@/lib/middleware/rate-limit'
import { logger, generateRequestId } from '@/lib/middleware/logging'
import { habitService } from '@/lib/services/habit-service'

type RouteParams = { params: Promise<{ id: string }> }

export async function GET(request: NextRequest, { params }: RouteParams) {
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
    const { id: habitId } = await params
    logger.request(request, requestId, userId)

    // Parse query params
    const { searchParams } = new URL(request.url)
    const today = new Date()
    const thirtyDaysAgo = new Date(today.getTime() - 30 * 24 * 60 * 60 * 1000)
    
    const startDate = searchParams.get('start_date') || thirtyDaysAgo.toISOString().split('T')[0]
    const endDate = searchParams.get('end_date') || today.toISOString().split('T')[0]

    // Validate habit exists and belongs to user
    const habitResult = await habitService.getById(habitId, userId)
    if (!habitResult.success) {
      return NextResponse.json(
        { success: false, error: 'Habit not found' },
        { status: 404 }
      )
    }

    const result = await habitService.getLogs(userId, startDate, endDate, habitId)

    if (!result.success) {
      return NextResponse.json(
        { success: false, error: result.error },
        { status: 500 }
      )
    }

    const duration = Date.now() - startTime
    logger.response(requestId, 200, duration, userId)

    return NextResponse.json(
      { 
        success: true, 
        data: {
          habit: habitResult.data,
          logs: result.data,
          period: { start_date: startDate, end_date: endDate }
        }
      },
      { headers: getRateLimitHeaders(rateLimitResult) }
    )
  } catch (error) {
    logger.error('Habit history error', error)
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    )
  }
}
