/**
 * Ad Check API Route
 * GET /api/ads/check - Check if user needs to view an ad
 */

export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from 'next/server'
import { validateAuth } from '@/lib/middleware/auth'
import { rateLimit, getRateLimitHeaders } from '@/lib/middleware/rate-limit'
import { adService, type AdPlacement } from '@/lib/services/ad-service'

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

    // Get placement from query params
    const { searchParams } = new URL(request.url)
    const placement = searchParams.get('placement') as AdPlacement

    if (!placement) {
      return NextResponse.json(
        { success: false, error: 'Placement is required' },
        { status: 400 }
      )
    }

    const result = await adService.shouldShowAd(userId, placement)

    if (!result.success) {
      return NextResponse.json({ success: false, error: result.error }, { status: 500 })
    }

    return NextResponse.json(
      { success: true, data: result.data },
      { headers: getRateLimitHeaders(rateLimitResult) }
    )
  } catch (error) {
    console.error('Ad check error:', error)
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 })
  }
}

