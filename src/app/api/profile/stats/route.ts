/**
 * Profile Stats API Route
 * GET /api/profile/stats - Get detailed profile statistics
 */

export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from 'next/server'
import { validateAuth } from '@/lib/middleware/auth'
import { rateLimit, getRateLimitHeaders } from '@/lib/middleware/rate-limit'
import { profileService } from '@/lib/services/profile-service'

export async function GET(request: NextRequest) {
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

    const result = await profileService.getStats(userId)

    if (!result.success) {
      return NextResponse.json(
        { success: false, error: result.error },
        { status: 500 }
      )
    }

    // Calculate level from XP
    const totalXp = result.data?.total_xp || 0
    const level = Math.floor(totalXp / 100) + 1

    // Calculate completion rate
    const completionRate = result.data?.total_completions && result.data?.total_habits
      ? Math.round((result.data.total_completions / (result.data.total_habits * 30)) * 100)
      : 0

    return NextResponse.json(
      {
        success: true,
        data: {
          ...result.data,
          level,
          completion_rate: Math.min(completionRate, 100),
        },
      },
      { headers: getRateLimitHeaders(rateLimitResult) }
    )
  } catch (error) {
    console.error('Profile stats GET error:', error)
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 })
  }
}

