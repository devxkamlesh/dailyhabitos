/**
 * Manual Plan Upgrade API Route (V2 Schema)
 * POST /api/billing/upgrade - Manually upgrade user plan (for admin/testing)
 */

export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from 'next/server'
import { validateAuth } from '@/lib/middleware/auth'
import { rateLimit, getRateLimitHeaders } from '@/lib/middleware/rate-limit'
import { createClient } from '@supabase/supabase-js'
import { env } from '@/lib/config/env'
import { z } from 'zod'

const upgradeSchema = z.object({
  plan: z.enum(['pro', 'premium']),
  durationMonths: z.number().min(1).max(12).default(1),
})

function getServiceClient() {
  return createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_KEY || env.SUPABASE_ANON_KEY, {
    auth: { autoRefreshToken: false, persistSession: false },
  })
}

export async function POST(request: NextRequest) {
  try {
    const rateLimitResult = await rateLimit(request, 'sensitive')
    if (!rateLimitResult.allowed) {
      return NextResponse.json(
        { success: false, error: 'Too many requests' },
        { status: 429, headers: getRateLimitHeaders(rateLimitResult) }
      )
    }

    const authResult = await validateAuth(request)
    if (!authResult.success || !authResult.context) {
      return NextResponse.json(
        { success: false, error: authResult.error },
        { status: authResult.status || 401 }
      )
    }

    const { userId, isAdmin } = authResult.context

    if (!isAdmin) {
      return NextResponse.json(
        { success: false, error: 'Admin access required for manual upgrades' },
        { status: 403 }
      )
    }

    const body = await request.json()
    const validation = upgradeSchema.safeParse(body)

    if (!validation.success) {
      return NextResponse.json(
        { success: false, error: validation.error.errors[0].message },
        { status: 400 }
      )
    }

    const { plan, durationMonths } = validation.data
    const supabase = getServiceClient()

    const expiresAt = new Date()
    expiresAt.setMonth(expiresAt.getMonth() + durationMonths)

    // V2: user_subscription table uses plan_key directly
    const { data: planData, error: planError } = await supabase
      .from('user_subscription')
      .upsert(
        {
          user_id: userId,
          plan_key: plan, // V2: plan_key directly stores 'pro' or 'premium'
          status: 'active',
          billing_cycle: durationMonths === 12 ? 'yearly' : 'monthly',
          price_paid: 0,
          started_at: new Date().toISOString(),
          expires_at: expiresAt.toISOString(),
          payment_provider: 'manual',
          cancelled_at: null,
        },
        { onConflict: 'user_id' }
      )
      .select()
      .single()

    if (planError) {
      console.error('Error updating plan:', planError)
      return NextResponse.json(
        { success: false, error: 'Failed to upgrade plan' },
        { status: 500 }
      )
    }

    console.log(`Manual upgrade: User ${userId} upgraded to ${plan}`)

    return NextResponse.json(
      {
        success: true,
        data: {
          plan: planData.plan_key,
          status: planData.status,
          expiresAt: planData.expires_at,
        },
      },
      { headers: getRateLimitHeaders(rateLimitResult) }
    )
  } catch (error) {
    console.error('Manual upgrade error:', error)
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 })
  }
}
