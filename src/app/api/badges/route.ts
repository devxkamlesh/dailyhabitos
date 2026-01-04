/**
 * Badges API Route
 * GET /api/badges - Get all badges with user progress
 */

export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from 'next/server'
import { validateAuth } from '@/lib/middleware/auth'
import { rateLimit, getRateLimitHeaders } from '@/lib/middleware/rate-limit'
import { badgeService } from '@/lib/services/badge-service'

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

    // Get query params
    const { searchParams } = new URL(request.url)
    const category = searchParams.get('category')
    const rarity = searchParams.get('rarity')
    const earned = searchParams.get('earned')

    // Get badges with progress
    const result = await badgeService.getBadgesWithProgress(userId)

    if (!result.success) {
      return NextResponse.json({ success: false, error: result.error }, { status: 500 })
    }

    let badges = result.data || []

    // Apply filters
    if (category) {
      badges = badges.filter((b) => b.category === category)
    }
    if (rarity) {
      badges = badges.filter((b) => b.rarity === rarity)
    }
    if (earned === 'true') {
      badges = badges.filter((b) => b.is_earned)
    } else if (earned === 'false') {
      badges = badges.filter((b) => !b.is_earned)
    }

    return NextResponse.json(
      { success: true, data: badges },
      { headers: getRateLimitHeaders(rateLimitResult) }
    )
  } catch (error) {
    console.error('Badges GET error:', error)
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 })
  }
}

