/**
 * Rewards API Route
 * GET /api/rewards - Get user rewards
 */

export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from 'next/server'
import { validateAuth } from '@/lib/middleware/auth'
import { rateLimit, getRateLimitHeaders } from '@/lib/middleware/rate-limit'
import { rewardService } from '@/lib/services/reward-service'
import { createClient } from '@supabase/supabase-js'
import { env } from '@/lib/config/env'

function getServiceClient() {
  return createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_KEY || env.SUPABASE_ANON_KEY, {
    auth: { autoRefreshToken: false, persistSession: false },
  })
}

export async function GET(request: NextRequest) {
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
    const result = await rewardService.getRewards(userId)

    if (!result.success) {
      return NextResponse.json({ success: false, error: result.error }, { status: 500 })
    }

    const rewards = result.data!
    const levelProgress = rewardService.getLevelProgress(rewards.total_xp || rewards.xp)

    const supabase = getServiceClient()
    const { data: streakData } = await supabase
      .from('habit_streak')
      .select('current_streak, longest_streak')
      .eq('user_id', userId)
    
    let currentStreak = 0
    let longestStreak = 0
    if (streakData && streakData.length > 0) {
      currentStreak = Math.max(...streakData.map(s => s.current_streak || 0))
      longestStreak = Math.max(...streakData.map(s => s.longest_streak || 0))
    }

    return NextResponse.json({
      success: true,
      data: {
        userId: rewards.user_id,
        xp: rewards.xp,
        totalXp: rewards.total_xp,
        coins: rewards.coins,
        gems: rewards.gems,
        level: rewards.level,
        nextLevelXp: levelProgress.nextLevelXp,
        progress: levelProgress.progress,
        currentStreak,
        longestStreak,
        perfectDays: 0,
        currentTheme: null,
        currentAvatar: null,
        unlockedThemes: [],
        unlockedAvatars: [],
      },
    }, { headers: getRateLimitHeaders(rateLimitResult) })
  } catch (error: any) {
    console.error('Rewards GET error:', error)
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 })
  }
}

