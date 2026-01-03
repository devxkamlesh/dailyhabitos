/**
 * Plan API Route
 * GET /api/billing/plan - Get current user's plan and limits
 */

export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from 'next/server'
import { validateAuth } from '@/lib/middleware/auth'
import { rateLimit, getRateLimitHeaders } from '@/lib/middleware/rate-limit'
import { billingService, PLAN_LIMITS } from '@/lib/services/billing-service'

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

    const planResult = await billingService.getUserPlan(userId)

    if (!planResult.success) {
      return NextResponse.json({ success: false, error: planResult.error }, { status: 500 })
    }

    const plan = planResult.data!
    const limits = PLAN_LIMITS[plan.plan]

    return NextResponse.json(
      {
        success: true,
        data: {
          plan: plan.plan,
          status: plan.status,
          startedAt: plan.started_at,
          expiresAt: plan.expires_at,
          limits,
        },
      },
      { headers: getRateLimitHeaders(rateLimitResult) }
    )
  } catch (error) {
    console.error('Plan GET error:', error)
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 })
  }
}

