/**
 * Achievement Check API Route
 * POST /api/achievements/check - Check and award new badges
 */

export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from 'next/server'
import { validateAuth } from '@/lib/middleware/auth'
import { rateLimit } from '@/lib/middleware/rate-limit'
import { logger, generateRequestId } from '@/lib/middleware/logging'
import { AchievementService } from '@/lib/services/achievement-service'

export async function POST(req: NextRequest) {
  const requestId = generateRequestId()
  logger.request(req, requestId)

  try {
    // Auth check
    const authResult = await validateAuth(req)
    if (!authResult.success || !authResult.context) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Rate limit
    const rateLimitResult = await rateLimit(req, 'api')
    if (!rateLimitResult.allowed) {
      return NextResponse.json({ error: 'Rate limit exceeded' }, { status: 429 })
    }

    // Check and award badges
    const result = await AchievementService.checkAndAwardBadges(authResult.context.userId)

    return NextResponse.json({
      newBadges: result.newBadges,
      xpAwarded: result.xpAwarded,
      message: result.newBadges.length > 0 
        ? `Congratulations! You earned ${result.newBadges.length} new badge(s)!`
        : 'No new badges earned',
    })
  } catch (error) {
    logger.error(`[${requestId}] Achievement check error`, error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

