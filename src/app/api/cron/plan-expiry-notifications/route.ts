/**
 * Plan Expiry Notification Cron Job (V2 Schema)
 * POST /api/cron/plan-expiry-notifications - Send notifications for expiring plans
 */

export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { env } from '@/lib/config/env'

function getServiceClient() {
  return createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_KEY || env.SUPABASE_ANON_KEY, {
    auth: { autoRefreshToken: false, persistSession: false },
  })
}

function verifyCronSecret(request: NextRequest): boolean {
  const secret = process.env.CRON_SECRET
  if (!secret) return false
  const authHeader = request.headers.get('authorization')
  return authHeader === `Bearer ${secret}`
}

interface ExpiringPlan {
  user_id: string
  expires_at: string
  plan_key: string
}

export async function POST(request: NextRequest) {
  if (!verifyCronSecret(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const supabase = getServiceClient()
  const results = {
    notificationsSent: 0,
    errors: [] as string[],
  }

  try {
    const now = new Date()

    const windows = [
      { days: 7, type: 'expiry_7_days' },
      { days: 3, type: 'expiry_3_days' },
      { days: 1, type: 'expiry_1_day' },
      { days: 0, type: 'expiry_today' },
    ]

    for (const window of windows) {
      const targetDate = new Date(now)
      targetDate.setDate(targetDate.getDate() + window.days)

      const dayStart = new Date(targetDate)
      dayStart.setHours(0, 0, 0, 0)
      const dayEnd = new Date(targetDate)
      dayEnd.setHours(23, 59, 59, 999)

      // V2: user_subscription table - use plan_key and expires_at
      const { data: expiringPlans, error: queryError } = await supabase
        .from('user_subscription')
        .select('user_id, expires_at, plan_key')
        .eq('status', 'active')
        .gte('expires_at', dayStart.toISOString())
        .lte('expires_at', dayEnd.toISOString())

      if (queryError) {
        results.errors.push(`Query failed for ${window.type}: ${queryError.message}`)
        continue
      }

      if (!expiringPlans || expiringPlans.length === 0) continue

      for (const plan of expiringPlans as unknown as ExpiringPlan[]) {
        const planType = plan.plan_key || 'pro'
        if (planType === 'free') continue

        // V2: notification table
        const { data: existingNotif } = await supabase
          .from('notification')
          .select('id')
          .eq('user_id', plan.user_id)
          .eq('type', window.type)
          .gte('created_at', new Date(now.getTime() - 24 * 60 * 60 * 1000).toISOString())
          .single()

        if (existingNotif) continue

        const message = getExpiryMessage(window.days, planType)

        const { error: insertError } = await supabase
          .from('notification')
          .insert({
            user_id: plan.user_id,
            type: window.type,
            title: getExpiryTitle(window.days),
            message,
            action_url: '/subscription',
            is_read: false,
          })

        if (insertError) {
          results.errors.push(`Notification insert failed for ${plan.user_id}: ${insertError.message}`)
        } else {
          results.notificationsSent++
        }
      }
    }

    console.log(`Plan expiry notifications: ${results.notificationsSent} sent`)

    return NextResponse.json({
      success: true,
      results,
      timestamp: new Date().toISOString(),
    })
  } catch (error) {
    console.error('Plan expiry notification error:', error)
    return NextResponse.json({
      success: false,
      error: 'Notification job failed',
      results,
    }, { status: 500 })
  }
}

function getExpiryTitle(daysUntilExpiry: number): string {
  switch (daysUntilExpiry) {
    case 7: return 'Your plan expires in 7 days'
    case 3: return 'Your plan expires in 3 days'
    case 1: return 'Your plan expires tomorrow'
    case 0: return 'Your plan expires today'
    default: return 'Plan expiry reminder'
  }
}

function getExpiryMessage(days: number, planType: string): string {
  const planName = planType.charAt(0).toUpperCase() + planType.slice(1)

  if (days === 0) {
    return `Your ${planName} plan expires today. Renew now to keep your premium features.`
  }

  return `Your ${planName} plan expires in ${days} day${days > 1 ? 's' : ''}. Renew to continue enjoying premium features.`
}

export async function GET(request: NextRequest) {
  return POST(request)
}
