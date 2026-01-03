/**
 * Leaderboard History API
 * GET /api/leaderboard/history - Get user's rank history
 */

export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from 'next/server'
import { validateAuth } from '@/lib/middleware/auth'
import { rateLimit } from '@/lib/middleware/rate-limit'
import { logger, generateRequestId } from '@/lib/middleware/logging'
import { SocialService } from '@/lib/services/social-service'

export async function GET(req: NextRequest) {
  const requestId = generateRequestId()
  logger.request(req, requestId)

  try {
    const authResult = await validateAuth(req)
    if (!authResult.success || !authResult.context) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const rateLimitResult = await rateLimit(req, 'api')
    if (!rateLimitResult.allowed) {
      return NextResponse.json({ error: 'Rate limit exceeded' }, { status: 429 })
    }

    const { searchParams } = new URL(req.url)
    const days = parseInt(searchParams.get('days') || '30', 10)

    const history = await SocialService.getRankHistory(authResult.context.userId, days)
    const milestones = await SocialService.getUserRankMilestones(authResult.context.userId)

    return NextResponse.json({ history, milestones, days })
  } catch (error) {
    logger.error(`[${requestId}] Leaderboard history error`, error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

