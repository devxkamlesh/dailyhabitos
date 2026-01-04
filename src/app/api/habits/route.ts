/**
 * Habits API Route
 * Following HABITOS_MASTER_ARCHITECTURE.md - Section 4.1 API Routes
 */

export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from 'next/server'
import { validateAuth } from '@/lib/middleware/auth'
import { checkPlanLimit } from '@/lib/middleware/plan-check'
import { rateLimit, getRateLimitHeaders } from '@/lib/middleware/rate-limit'
import { logger, generateRequestId } from '@/lib/middleware/logging'
import { habitService } from '@/lib/services/habit-service'

/**
 * GET /api/habits - Get all habits for authenticated user
 */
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

    const result = await habitService.getWithTodayStatus(userId)

    if (!result.success) {
      logger.error('Failed to fetch habits', result.error, { userId })
      return NextResponse.json({ success: false, error: result.error }, { status: 500 })
    }

    return NextResponse.json({ success: true, data: result.data }, { headers: getRateLimitHeaders(rateLimitResult) })
  } catch (error: any) {
    logger.error('Habits GET error', error)
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 })
  }
}

/**
 * POST /api/habits - Create a new habit
 */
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

    const planCheck = await checkPlanLimit(userId, 'habits.create')
    if (!planCheck.allowed) {
      return NextResponse.json({ 
        success: false, 
        error: planCheck.message || 'Habit limit reached', 
        upgradeRequired: planCheck.upgradeRequired,
        currentCount: planCheck.currentCount,
        limit: planCheck.limit
      }, { status: 403 })
    }

    const body = await request.json()
    const result = await habitService.create(userId, body)

    if (!result.success) {
      return NextResponse.json({ success: false, error: result.error }, { status: 400 })
    }

    return NextResponse.json({ success: true, data: result.data }, { status: 201, headers: getRateLimitHeaders(rateLimitResult) })
  } catch (error: any) {
    logger.error('Habits POST error', error)
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 })
  }
}
