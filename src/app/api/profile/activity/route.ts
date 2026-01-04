/**
 * Profile Activity Heatmap API Route
 * GET /api/profile/activity - Get activity heatmap data (365 days)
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
    const { searchParams } = new URL(request.url)
    const days = parseInt(searchParams.get('days') || '365')

    const result = await profileService.getActivityHeatmap(userId, days)

    if (!result.success) {
      return NextResponse.json(
        { success: false, error: result.error },
        { status: 500 }
      )
    }

    // Transform data to include activity level (0-4)
    const transformedData = result.data?.data.map(entry => {
      const ratio = entry.total_habits > 0 
        ? entry.habits_completed / entry.total_habits 
        : 0
      
      let level: 0 | 1 | 2 | 3 | 4 = 0
      if (ratio > 0) level = 1
      if (ratio >= 0.25) level = 2
      if (ratio >= 0.5) level = 3
      if (ratio >= 0.75) level = 4

      return { ...entry, level }
    }) || []

    // Get current streak from rewards
    const statsResult = await profileService.getStats(userId)

    return NextResponse.json(
      {
        success: true,
        data: {
          data: transformedData,
          total_days: result.data?.summary.total_days || 0,
          perfect_days: result.data?.summary.perfect_days || 0,
          current_streak: statsResult.data?.current_streak || 0,
        },
      },
      { headers: getRateLimitHeaders(rateLimitResult) }
    )
  } catch (error) {
    console.error('Profile activity GET error:', error)
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 })
  }
}

