/**
 * Profile Privacy API Route
 * PUT /api/profile/privacy - Update privacy settings
 */

export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from 'next/server'
import { validateAuth } from '@/lib/middleware/auth'
import { rateLimit, getRateLimitHeaders } from '@/lib/middleware/rate-limit'
import { profileService } from '@/lib/services/profile-service'

export async function PUT(request: NextRequest) {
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
    const body = await request.json()

    // Validate privacy level
    if (body.privacy_level && !['public', 'friends', 'private'].includes(body.privacy_level)) {
      return NextResponse.json(
        { success: false, error: 'Invalid privacy level' },
        { status: 400 }
      )
    }

    const result = await profileService.updatePrivacy(userId, {
      privacy_level: body.privacy_level,
      show_on_leaderboard: body.show_on_leaderboard,
    })

    if (!result.success) {
      return NextResponse.json(
        { success: false, error: result.error },
        { status: 500 }
      )
    }

    return NextResponse.json(
      { success: true, message: 'Privacy settings updated' },
      { headers: getRateLimitHeaders(rateLimitResult) }
    )
  } catch (error) {
    console.error('Profile privacy PUT error:', error)
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 })
  }
}

