/**
 * Habit Completion API Route
 * POST /api/habits/[id]/complete - Complete a habit for today
 * 
 * Focus habits (requires_focus=true) can ONLY be completed via focus_timer source.
 * Regular habits can be completed manually.
 * 
 * Focus habit rewards: 20 XP (2x) + 3 coins
 * Regular habit rewards: xp_reward value (default 10 XP)
 */

export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from 'next/server'
import { validateAuth } from '@/lib/middleware/auth'
import { rateLimit, getRateLimitHeaders } from '@/lib/middleware/rate-limit'
import { logger, generateRequestId } from '@/lib/middleware/logging'
import { habitService } from '@/lib/services/habit-service'

type RouteParams = { params: Promise<{ id: string }> }

/**
 * POST /api/habits/[id]/complete - Complete habit for today
 */
export async function POST(request: NextRequest, { params }: RouteParams) {
  const requestId = generateRequestId()
  let userId: string | undefined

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

    userId = authResult.context!.userId
    const { id: habitId } = await params
    logger.request(request, requestId, userId)

    // Parse body (may be empty for simple boolean completion)
    let body = {}
    try {
      body = await request.json()
    } catch {
      // Empty body is fine for boolean habits
    }

    const result = await habitService.complete(habitId, userId, body)

    if (!result.success) {
      // Check if it's a focus habit error
      if (result.error?.includes('focus timer')) {
        return NextResponse.json(
          { success: false, error: result.error, requiresFocusTimer: true },
          { status: 400 }
        )
      }
      return NextResponse.json(
        { success: false, error: result.error },
        { status: 400 }
      )
    }

    logger.info('Habit completed', { 
      habitId, 
      userId, 
      xpEarned: result.data?.xp_earned,
      coinsEarned: result.data?.coins_earned,
      newStreak: result.data?.new_streak
    })

    return NextResponse.json(
      { success: true, data: result.data },
      { headers: getRateLimitHeaders(rateLimitResult) }
    )
  } catch (error: any) {
    logger.error('Habit complete error', error)
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    )
  }
}
