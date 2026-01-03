/**
 * Schedule Plan Change API Route (V2 Schema)
 * POST /api/billing/schedule-change - Schedule upgrade/downgrade for next billing period
 */

export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from 'next/server'
import { validateAuth } from '@/lib/middleware/auth'
import { rateLimit, getRateLimitHeaders } from '@/lib/middleware/rate-limit'
import { createClient } from '@supabase/supabase-js'
import { env } from '@/lib/config/env'
import { z } from 'zod'

const scheduleChangeSchema = z.object({
  targetPlan: z.enum(['free', 'pro', 'premium']),
})

function getServiceClient() {
  return createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_KEY || env.SUPABASE_ANON_KEY, {
    auth: { autoRefreshToken: false, persistSession: false },
  })
}

export async function POST(request: NextRequest) {
  try {
    const rateLimitResult = await rateLimit(request, 'api')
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

    const { userId } = authResult.context

    const body = await request.json()
    const validation = scheduleChangeSchema.safeParse(body)

    if (!validation.success) {
      return NextResponse.json(
        { success: false, error: validation.error.errors[0].message },
        { status: 400 }
      )
    }

    const { targetPlan } = validation.data
    const supabase = getServiceClient()

    // Get current subscription
    const { data: currentSub, error: subError } = await supabase
      .from('user_subscription')
      .select('id, plan_key, expires_at, status')
      .eq('user_id', userId)
      .eq('status', 'active')
      .single()

    if (subError || !currentSub) {
      // No active subscription - if downgrading to free, nothing to do
      if (targetPlan === 'free') {
        return NextResponse.json({
          success: true,
          data: {
            currentPlan: 'free',
            scheduledPlan: 'free',
            effectiveDate: new Date().toISOString(),
          },
        })
      }
      return NextResponse.json(
        { success: false, error: 'No active subscription found' },
        { status: 400 }
      )
    }

    const currentPlan = currentSub.plan_key

    // Validate plan change direction
    const planOrder = { free: 0, pro: 1, premium: 2 }
    const isDowngrade = planOrder[targetPlan as keyof typeof planOrder] < planOrder[currentPlan as keyof typeof planOrder]
    const isUpgrade = planOrder[targetPlan as keyof typeof planOrder] > planOrder[currentPlan as keyof typeof planOrder]

    if (!isDowngrade && !isUpgrade) {
      return NextResponse.json(
        { success: false, error: 'Already on this plan' },
        { status: 400 }
      )
    }

    // For downgrades, schedule the change for end of billing period
    if (isDowngrade) {
      // Update subscription to mark scheduled downgrade
      const { error: updateError } = await supabase
        .from('user_subscription')
        .update({
          scheduled_plan_key: targetPlan === 'free' ? null : targetPlan,
          status: targetPlan === 'free' ? 'cancelled' : 'active',
          cancelled_at: targetPlan === 'free' ? new Date().toISOString() : null,
          auto_renew: false,
          updated_at: new Date().toISOString(),
        })
        .eq('id', currentSub.id)

      if (updateError) {
        console.error('Error scheduling plan change:', updateError)
        return NextResponse.json(
          { success: false, error: 'Failed to schedule plan change' },
          { status: 500 }
        )
      }

      // Log the change
      await supabase.from('subscription_history').insert({
        user_id: userId,
        subscription_id: currentSub.id,
        action: isDowngrade ? 'scheduled_downgrade' : 'scheduled_upgrade',
        from_plan: currentPlan,
        to_plan: targetPlan,
        metadata: { effective_date: currentSub.expires_at },
      })

      return NextResponse.json(
        {
          success: true,
          data: {
            currentPlan,
            scheduledPlan: targetPlan,
            effectiveDate: currentSub.expires_at,
          },
        },
        { headers: getRateLimitHeaders(rateLimitResult) }
      )
    }

    // For upgrades, they need to pay - redirect to payment flow
    return NextResponse.json(
      { success: false, error: 'For upgrades, please use the payment flow' },
      { status: 400 }
    )
  } catch (error) {
    console.error('Schedule plan change error:', error)
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 })
  }
}
