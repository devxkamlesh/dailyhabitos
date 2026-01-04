/**
 * Order Cleanup Cron Job (V2 Schema)
 * POST /api/cron/cleanup-orders - Expire stale orders and cleanup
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
  if (!secret) {
    console.warn('CRON_SECRET not configured - cron jobs disabled')
    return false
  }

  const authHeader = request.headers.get('authorization')
  return authHeader === `Bearer ${secret}`
}

export async function POST(request: NextRequest) {
  if (!verifyCronSecret(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const supabase = getServiceClient()
  const results = {
    expiredOrders: 0,
    expiredPlans: 0,
    errors: [] as string[],
  }

  try {
    // 1. Expire stale orders (V2: payment_order table)
    const thirtyMinutesAgo = new Date(Date.now() - 30 * 60 * 1000).toISOString()

    const { data: expiredOrders, error: orderError } = await supabase
      .from('payment_order')
      .update({
        status: 'expired',
        updated_at: new Date().toISOString(),
      })
      .eq('status', 'created')
      .lt('created_at', thirtyMinutesAgo)
      .select('id')

    if (orderError) {
      results.errors.push(`Order expiration failed: ${orderError.message}`)
    } else {
      results.expiredOrders = expiredOrders?.length || 0
    }

    // 2. Expire subscriptions past their end date (V2: user_subscription table - use expires_at)
    const now = new Date().toISOString()

    const { data: expiredPlans, error: planError } = await supabase
      .from('user_subscription')
      .update({
        status: 'expired',
      })
      .eq('status', 'active')
      .lt('expires_at', now)
      .select('user_id, plan_key')

    if (planError) {
      results.errors.push(`Plan expiration failed: ${planError.message}`)
    } else {
      results.expiredPlans = expiredPlans?.length || 0

      if (expiredPlans && expiredPlans.length > 0) {
        console.log(`Expired ${expiredPlans.length} plans:`,
          expiredPlans.map(p => `${p.user_id} (${p.plan_key || 'unknown'})`).join(', ')
        )
      }
    }

    console.log(`Cron cleanup completed: ${results.expiredOrders} orders expired, ${results.expiredPlans} plans downgraded`)

    return NextResponse.json({
      success: true,
      results,
      timestamp: new Date().toISOString(),
    })
  } catch (error) {
    console.error('Cron cleanup error:', error)
    return NextResponse.json({
      success: false,
      error: 'Cleanup failed',
      results,
    }, { status: 500 })
  }
}

export async function GET(request: NextRequest) {
  return POST(request)
}
