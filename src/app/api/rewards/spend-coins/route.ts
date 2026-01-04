/**
 * Spend Coins API Route
 * POST /api/rewards/spend-coins - Spend coins with optimistic locking
 */

export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from 'next/server'
import { validateAuth } from '@/lib/middleware/auth'
import { rateLimit, getRateLimitHeaders } from '@/lib/middleware/rate-limit'
import { rewardService } from '@/lib/services/reward-service'
import { z } from 'zod'

const spendCoinsSchema = z.object({
  amount: z.number().int().positive('Amount must be positive'),
  reason: z.string().min(1).max(200),
  expectedVersion: z.number().int().positive('Version is required'),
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
    const validation = spendCoinsSchema.safeParse(body)

    if (!validation.success) {
      return NextResponse.json(
        { success: false, error: validation.error.errors[0].message },
        { status: 400 }
      )
    }

    const { amount, reason, expectedVersion } = validation.data
    const result = await rewardService.spendCoins(userId, expectedVersion, amount, reason)

    if (!result.success) {
      const status = result.errorCode === 'VERSION_MISMATCH' ? 409 : 400
      return NextResponse.json(
        { success: false, error: result.error, errorCode: result.errorCode },
        { status }
      )
    }

    return NextResponse.json(
      { success: true, data: result.data },
      { headers: getRateLimitHeaders(rateLimitResult) }
    )
  } catch (error) {
    console.error('Spend coins error:', error)
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 })
  }
}

