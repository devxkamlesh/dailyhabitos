/**
 * Achievements API Routes
 * GET /api/achievements - Get user's badges and progress
 */

export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from 'next/server'
import { validateAuth } from '@/lib/middleware/auth'
import { rateLimit } from '@/lib/middleware/rate-limit'
import { logger, generateRequestId } from '@/lib/middleware/logging'
import { AchievementService } from '@/lib/services/achievement-service'

export async function GET(req: NextRequest) {
  const requestId = generateRequestId()
      let userId: string | undefined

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

    userId = authResult.context.userId

    // Get all badges and user's earned badges
    const [allBadges, userBadges, progress] = await Promise.all([
      AchievementService.getAllBadges(),
      AchievementService.getUserBadges(userId),
      AchievementService.getProgress(userId),
    ])

    const earnedBadgeIds = new Set(userBadges.map(ub => ub.badge_id))
    const totalXpFromBadges = userBadges.reduce((sum, ub) => sum + (ub.badge?.xp_reward || 0), 0)

    return NextResponse.json({
      badges: allBadges.map(badge => ({
        ...badge,
        earned: earnedBadgeIds.has(badge.id),
        earnedAt: userBadges.find(ub => ub.badge_id === badge.id)?.earned_at,
        progress: progress.find(p => p.badge_id === badge.id),
      })),
      earnedCount: userBadges.length,
      totalCount: allBadges.length,
      totalXpFromBadges,
      recentBadges: userBadges.slice(0, 5),
    })
  } catch (error: any) {
    logger.error(`[${requestId}] Achievements API error`, error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

