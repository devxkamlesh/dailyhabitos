/**
 * Social/Friends Leaderboard API
 * GET /api/social-leaderboard - Get friends leaderboard with weekly winner & streak champion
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

    let data: Awaited<ReturnType<typeof SocialService.getFriendsLeaderboardExtended>>
    
    try {
      data = await SocialService.getFriendsLeaderboardExtended(authResult.context.userId)
    } catch (err) {
      logger.error(`[${requestId}] Failed to get extended leaderboard, using fallback`, err)
      // Fallback to basic friends leaderboard
      try {
        const basicLeaderboard = await SocialService.getFriendsLeaderboard(authResult.context.userId)
        data = {
          leaderboard: basicLeaderboard.map(entry => ({
            ...entry,
            xp_this_week: 0,
            last_active: null,
            is_active_today: false,
          })),
          weeklyWinner: basicLeaderboard[0] || null,
          streakChampion: [...basicLeaderboard].sort((a, b) => b.current_streak - a.current_streak)[0] || null,
        }
      } catch {
        // Return empty data if all fails
        data = {
          leaderboard: [],
          weeklyWinner: null,
          streakChampion: null,
        }
      }
    }

    // Get user's rank in friends leaderboard
    const userRank = data.leaderboard.find((e) => e.user_id === authResult.context!.userId)?.rank || 0

    return NextResponse.json({
      success: true,
      data: {
        ...data,
        userRank,
        totalFriends: Math.max(0, data.leaderboard.length - 1), // Exclude self
        activeToday: data.leaderboard.filter((e) => e.is_active_today).length,
      },
    })
  } catch (error) {
    logger.error(`[${requestId}] Social leaderboard error`, error)
    // Return empty data instead of error to prevent UI crash
    return NextResponse.json({
      success: true,
      data: {
        leaderboard: [],
        weeklyWinner: null,
        streakChampion: null,
        userRank: 0,
        totalFriends: 0,
        activeToday: 0,
      },
    })
  }
}

