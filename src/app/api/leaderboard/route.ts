/**
 * Leaderboard API Routes
 * GET /api/leaderboard - Get global, friends, streak, or level leaderboard
 */

export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from 'next/server'
import { validateAuth } from '@/lib/middleware/auth'
import { rateLimit } from '@/lib/middleware/rate-limit'
import { logger, generateRequestId } from '@/lib/middleware/logging'
import { SocialService } from '@/lib/services/social-service'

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

    const { searchParams } = new URL(req.url)
    const type = searchParams.get('type') || 'global'
    const sortBy = (searchParams.get('sort_by') || 'xp') as 'xp' | 'streak' | 'level'
    const timeFilter = (searchParams.get('time_filter') || 'all_time') as 'daily' | 'weekly' | 'monthly' | 'all_time'
    const limit = parseInt(searchParams.get('limit') || '100', 10)
    const offset = parseInt(searchParams.get('offset') || '0', 10)

    let leaderboard: any[] = []
    let userRank = { global: 0, friends: 0 }
    let previousRank: { global: number | null; streak: number | null; level: number | null } = { global: null, streak: null, level: null }
    let milestone: { milestone_type: string; is_new: boolean } | null = null

    try {
      if (type === 'friends') {
        leaderboard = await SocialService.getFriendsLeaderboard(userId)
      } else {
        // Try time-filtered leaderboard, fallback to global
        try {
          leaderboard = await SocialService.getLeaderboardByTime(timeFilter, sortBy, limit, offset)
        } catch {
          // Fallback to simple global leaderboard
          leaderboard = await SocialService.getGlobalLeaderboard(limit)
        }
      }

      // Get user's current and previous rank
      userRank = await SocialService.getUserRank(userId)
      
      try {
        previousRank = await SocialService.getPreviousRank(userId)
      } catch {
        // Ignore if history table doesn't exist
      }

      // Check for rank milestones
      const currentRank = type === 'friends' ? userRank.friends : userRank.global
      try {
        milestone = await SocialService.checkRankMilestone(
          userId,
          currentRank,
          sortBy === 'streak' ? 'streak' : sortBy === 'level' ? 'level' : 'global'
        )
      } catch {
        // Ignore if milestone function doesn't exist
      }
    } catch (err) {
      logger.error(`[${requestId}] Leaderboard data fetch error`, err)
      // Return empty leaderboard instead of error
    }

    const currentRank = type === 'friends' ? userRank.friends : userRank.global

    return NextResponse.json({
      success: true,
      data: {
        leaderboard,
        userRank: currentRank,
        previousRank: type === 'friends' ? null : (
          sortBy === 'streak' ? previousRank.streak :
          sortBy === 'level' ? previousRank.level :
          previousRank.global
        ),
        type,
        sortBy,
        timeFilter,
        milestone: milestone?.is_new ? milestone : null,
        pagination: {
          limit,
          offset,
          hasMore: leaderboard.length === limit,
        },
      },
    })
  } catch (error: any) {
    logger.error(`[${requestId}] Leaderboard API error`, error)
    // Return empty data instead of error to prevent UI crash
    return NextResponse.json({
      success: true,
      data: {
        leaderboard: [],
        userRank: 0,
        previousRank: null,
        type: 'global',
        sortBy: 'xp',
        timeFilter: 'all_time',
        milestone: null,
        pagination: {
          limit: 100,
          offset: 0,
          hasMore: false,
        },
      },
    })
  }
}

