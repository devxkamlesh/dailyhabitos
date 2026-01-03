/**
 * Public Profile API Route
 * GET /api/profile/[id] - Get public profile by user ID
 */

export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from 'next/server'
import { validateAuth } from '@/lib/middleware/auth'
import { rateLimit, getRateLimitHeaders } from '@/lib/middleware/rate-limit'
import { profileService } from '@/lib/services/profile-service'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    // Rate limiting
    const rateLimitResult = await rateLimit(request, 'api')
    if (!rateLimitResult.allowed) {
      return NextResponse.json(
        { success: false, error: 'Too many requests' },
        { status: 429, headers: getRateLimitHeaders(rateLimitResult) }
      )
    }

    const { id: targetUserId } = await params

    // Optional authentication (for privacy checks)
    let viewerId: string | undefined
    const authResult = await validateAuth(request)
    if (authResult.success) {
      viewerId = authResult.context!.userId
    }

    const result = await profileService.getPublicProfile(targetUserId, viewerId)

    if (!result.success) {
      return NextResponse.json(
        { success: false, error: result.error },
        { status: 404 }
      )
    }

    // Get featured badges
    const badgesResult = await profileService.getFeaturedBadges(targetUserId)

    // Get tenure badge
    const tenureBadge = result.data?.profile.created_at
      ? profileService.getTenureBadge(result.data.profile.created_at as string)
      : null

    return NextResponse.json(
      {
        success: true,
        data: {
          ...result.data,
          featured_badges: badgesResult.data || [],
          tenure_badge: tenureBadge,
        },
      },
      { headers: getRateLimitHeaders(rateLimitResult) }
    )
  } catch (error) {
    console.error('Public profile GET error:', error)
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 })
  }
}
