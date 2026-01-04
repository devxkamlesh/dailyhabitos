import { NextRequest, NextResponse } from 'next/server'
import { createServiceClient, createClient } from '@/lib/supabase/server'
import { withLogging } from '@/lib/api/with-logging'

export const dynamic = 'force-dynamic'

// Plan limits configuration (Updated January 2026)
// Free: All core features unlimited, with ads
// Pro: ₹49/mo - No ads + Analytics + Custom Icons + CSV Export
// Premium: ₹89/mo - Everything in Pro + JSON Export + Priority Support
const PLAN_LIMITS = {
  free: {
    max_habits: -1, // Unlimited
    max_focus_sessions_daily: -1, // Unlimited
    max_friends: -1, // Unlimited
    max_journal_entries_monthly: -1, // Unlimited
    xp_multiplier: 1.0,
    coin_multiplier: 1.0,
    daily_bonus_xp: 0,
    focus_coins_bonus: 0,
    has_ads: true,
    has_analytics_weekly: false,
    has_analytics_monthly: false,
    has_analytics_yearly: false,
    has_custom_icons: false,
    has_export_csv: false,
    has_export_json: false,
    has_email_support: false,
    has_priority_support: false,
    shop_discount_percent: 0,
    level_cap: -1, // Unlimited
  },
  pro: {
    max_habits: -1,
    max_focus_sessions_daily: -1,
    max_friends: -1,
    max_journal_entries_monthly: -1,
    xp_multiplier: 1.2,
    coin_multiplier: 1.2,
    daily_bonus_xp: 50,
    focus_coins_bonus: 3,
    has_ads: false,
    has_analytics_weekly: true,
    has_analytics_monthly: true,
    has_analytics_yearly: true,
    has_custom_icons: true,
    has_export_csv: true,
    has_export_json: false,
    has_email_support: true,
    has_priority_support: false,
    shop_discount_percent: 15,
    level_cap: -1,
  },
  premium: {
    max_habits: -1,
    max_focus_sessions_daily: -1,
    max_friends: -1,
    max_journal_entries_monthly: -1,
    xp_multiplier: 1.5,
    coin_multiplier: 1.5,
    daily_bonus_xp: 100,
    focus_coins_bonus: 5,
    has_ads: false,
    has_analytics_weekly: true,
    has_analytics_monthly: true,
    has_analytics_yearly: true,
    has_custom_icons: true,
    has_export_csv: true,
    has_export_json: true,
    has_email_support: true,
    has_priority_support: true,
    shop_discount_percent: 25,
    level_cap: -1,
  },
}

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

      const limits = PLAN_LIMITS[planKey as keyof typeof PLAN_LIMITS] || PLAN_LIMITS.free

      // Get pricing from subscription_plan table
      const { data: planData } = await serviceClient
        .from('subscription_plan')
        .select('price_monthly, price_yearly')
        .eq('key', planKey)
        .single()

      return NextResponse.json({
        success: true,
        data: {
          plan: planKey,
          status,
          expires_at: expiresAt,
          is_trial: isTrial,
          limits,
          usage: null, // Could fetch usage stats here if needed
          pricing: {
            monthly: planData?.price_monthly || 0,
            yearly: planData?.price_yearly || 0,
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
