/**
 * Check Badges API Route
 * POST /api/badges/check - Check and award badges based on user progress
 */

export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from 'next/server'
import { validateAuth } from '@/lib/middleware/auth'
import { rateLimit, getRateLimitHeaders } from '@/lib/middleware/rate-limit'
import { badgeService } from '@/lib/services/badge-service'

export async function POST(request: NextRequest) {
  try {
    // Rate limiting
    const rateLimitResult = await rateLimit(request, 'api')
    if (!rateLimitResult.allowed) {
      return NextResponse.json(
        { success: false, error: 'Too many requests' },
        { status: 429, headers: getRateLimitHeaders(rateLimitResult) }
      )
    }

    // Authentication
    const authResult = await validateAuth(request)
    if (!authResult.success) {
      return NextResponse.json(
        { success: false, error: authResult.error },
        { status: authResult.status || 401 }
      )
    }

    const { userId } = authResult.context!

    const result = await badgeService.checkAndAwardBadges(userId)

    if (!result.success) {
      return NextResponse.json({ success: false, error: result.error }, { status: 500 })
    }

    const newBadges = result.data || []

    // Calculate total rewards from new badges
    const totalXp = newBadges.reduce((sum, b) => sum + (b.xp_reward || 0), 0)
    const totalCoins = newBadges.reduce((sum, b) => sum + (b.coin_reward || 0), 0)
    const totalAp = newBadges.reduce((sum, b) => sum + (b.ap_reward || 0), 0)

    return NextResponse.json(
      {
        success: true,
        data: {
          new_badges: newBadges,
          xp_earned: totalXp,
          coins_earned: totalCoins,
          ap_earned: totalAp,
        },
      },
      { headers: getRateLimitHeaders(rateLimitResult) }
    )
  } catch (error) {
    console.error('Check badges POST error:', error)
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 })
  }
}

