/**
 * Plan Limit Check API Route
 * GET /api/plans/check?type=habits|focus|friends|journal|streak_freeze
 */

export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from 'next/server'
import { validateAuth } from '@/lib/middleware/auth'
import { rateLimit } from '@/lib/middleware/rate-limit'
import { planService } from '@/lib/services/plan-service'

const LIMIT_TYPES = ['habits', 'focus', 'friends', 'journal', 'streak_freeze'] as const
type LimitType = typeof LIMIT_TYPES[number]

export async function GET(request: NextRequest) {
  try {
    // Rate limiting
    const rateLimitResult = await rateLimit(request, 'api')
    if (!rateLimitResult.allowed) {
      return NextResponse.json({ success: false, error: 'Too many requests' }, { status: 429 })
    }

    // Auth required
    const authResult = await validateAuth(request)
    if (!authResult.success || !authResult.context) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const limitType = searchParams.get('type') as LimitType

    if (!limitType || !LIMIT_TYPES.includes(limitType)) {
      return NextResponse.json(
        { success: false, error: 'Invalid limit type. Must be one of: ' + LIMIT_TYPES.join(', ') },
        { status: 400 }
      )
    }

    const userId = authResult.context.userId
    let result

    switch (limitType) {
      case 'habits':
        result = await planService.checkHabitLimit(userId)
        break
      case 'focus':
        result = await planService.checkFocusSessionLimit(userId)
        break
      case 'friends':
        result = await planService.checkFriendsLimit(userId)
        break
      case 'journal':
        result = await planService.checkJournalLimit(userId)
        break
      case 'streak_freeze':
        result = await planService.checkStreakFreezeLimit(userId)
        break
      default:
        return NextResponse.json({ success: false, error: 'Unknown limit type' }, { status: 400 })
    }

    if (!result.success) {
      return NextResponse.json({ success: false, error: result.error }, { status: 500 })
    }

    return NextResponse.json({
      success: true,
      data: result.data,
    })
  } catch (error) {
    console.error('Plan check API error:', error)
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 })
  }
}

