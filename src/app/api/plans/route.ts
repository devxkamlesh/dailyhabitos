import { NextRequest, NextResponse } from 'next/server'
import { createServiceClient, createClient } from '@/lib/supabase/server'
import { withLogging } from '@/lib/api/with-logging'
import { planService, PLAN_PRICING } from '@/lib/services/plan-service'

export const dynamic = 'force-dynamic'

async function handler(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const isUserRequest = searchParams.get('user') === 'true'

    // If user=true, return current user's plan with limits
    if (isUserRequest) {
      const supabase = await createClient()
      const { data: { user } } = await supabase.auth.getUser()

      if (!user) {
        return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })
      }

      const serviceClient = createServiceClient()

      // Get user's active subscription
      const { data: subscription } = await serviceClient
        .from('user_subscription')
        .select('plan_key, status, expires_at, started_at')
        .eq('user_id', user.id)
        .eq('status', 'active')
        .single()

      // Check if subscription is valid (not expired)
      let planKey = 'free'
      let status = 'active'
      let expiresAt = null
      let isTrial = false

      if (subscription) {
        const isExpired = subscription.expires_at && new Date(subscription.expires_at) < new Date()
        if (!isExpired) {
          planKey = subscription.plan_key || 'free'
          status = subscription.status
          expiresAt = subscription.expires_at
        }
      }

      // Get plan limits from plan service
      const planResult = await planService.getUserPlan(user.id)
      const limits = planResult.data?.limits

      // Get pricing from PLAN_PRICING constant
      const pricing = PLAN_PRICING[planKey as keyof typeof PLAN_PRICING] || PLAN_PRICING.free

      return NextResponse.json({
        success: true,
        data: {
          plan: planKey,
          status,
          expires_at: expiresAt,
          is_trial: isTrial,
          limits,
          usage: null,
          pricing: {
            monthly: pricing.monthly,
            yearly: pricing.yearly,
            currency: pricing.currency,
          },
        },
      })
    }

    // Default: return all plans
    const serviceClient = createServiceClient()

    const { data: plans, error } = await serviceClient
      .from('subscription_plan')
      .select('key, name, description, price_monthly, price_yearly, currency, features, limits, is_featured, sort_order')
      .eq('is_active', true)
      .order('sort_order', { ascending: true })

    if (error) {
      console.error('Error fetching plans:', error)
      return NextResponse.json({ success: false, error: error.message }, { status: 500 })
    }

    return NextResponse.json({ success: true, data: plans || [] })
  } catch (error) {
    console.error('Plans GET error:', error)
    return NextResponse.json({ success: false, error: 'Failed to fetch plans' }, { status: 500 })
  }
}

export const GET = withLogging(handler)
