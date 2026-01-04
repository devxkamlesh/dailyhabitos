/**
 * Level Rewards API Route
 * GET /api/levels/rewards - Get all level rewards
 * POST /api/levels/rewards - Claim a level reward
 */

export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from 'next/server'
import { validateAuth } from '@/lib/middleware/auth'
import { rateLimit, getRateLimitHeaders } from '@/lib/middleware/rate-limit'
import { levelService } from '@/lib/services/level-service'
import { z } from 'zod'

const claimSchema = z.object({
  level: z.number().int().min(1).max(100),
})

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

    // Get all level rewards and user's claims
    const [rewardsResult, claimsResult] = await Promise.all([
      levelService.getAllLevelRewards(),
      levelService.getUserLevelClaims(userId),
    ])

    if (!rewardsResult.success) {
      return NextResponse.json({ success: false, error: rewardsResult.error }, { status: 500 })
    }

    const claimedLevels = new Set(claimsResult.data?.map((c) => c.level) || [])

    const rewardsWithStatus = rewardsResult.data?.map((reward) => ({
      ...reward,
      is_claimed: claimedLevels.has(reward.level),
    }))

    return NextResponse.json(
      { success: true, data: rewardsWithStatus },
      { headers: getRateLimitHeaders(rateLimitResult) }
    )
  } catch (error) {
    console.error('Level rewards GET error:', error)
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 })
  }
}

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

    // Parse and validate body
    const body = await request.json()
    const validation = claimSchema.safeParse(body)

    if (!validation.success) {
      return NextResponse.json(
        { success: false, error: 'Invalid request', details: validation.error.errors },
        { status: 400 }
      )
    }

    const { level } = validation.data

    const result = await levelService.claimLevelReward(userId, level)

    if (!result.success) {
      return NextResponse.json({ success: false, error: result.error }, { status: 400 })
    }

    return NextResponse.json(
      { success: true, data: result.data },
      { headers: getRateLimitHeaders(rateLimitResult) }
    )
  } catch (error) {
    console.error('Level rewards POST error:', error)
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 })
  }
}

