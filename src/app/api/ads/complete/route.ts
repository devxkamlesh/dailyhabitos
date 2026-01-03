/**
 * Complete Rewarded Ad API Route
 * POST /api/ads/complete - Complete a rewarded ad and get coins
 */

export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from 'next/server'
import { validateAuth } from '@/lib/middleware/auth'
import { rateLimit, getRateLimitHeaders } from '@/lib/middleware/rate-limit'
import { adService } from '@/lib/services/ad-service'
import { z } from 'zod'

const completeAdSchema = z.object({
  impressionId: z.string().uuid('Invalid impression ID'),
  durationSeconds: z.number().int().positive('Duration must be positive'),
})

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

    const body = await request.json()
    const validation = completeAdSchema.safeParse(body)

    if (!validation.success) {
      return NextResponse.json(
        { success: false, error: validation.error.errors[0].message },
        { status: 400 }
      )
    }

    const { impressionId, durationSeconds } = validation.data

    const result = await adService.completeRewardedAd(userId, impressionId, durationSeconds)

    if (!result.success) {
      return NextResponse.json({ success: false, error: result.error }, { status: 400 })
    }

    return NextResponse.json(
      { success: true, data: result.data },
      { headers: getRateLimitHeaders(rateLimitResult) }
    )
  } catch (error) {
    console.error('Complete ad error:', error)
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 })
  }
}

