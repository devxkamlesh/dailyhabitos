import { NextRequest, NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase/server'

export const dynamic = 'force-dynamic'

function verifyCronSecret(request: NextRequest): boolean {
  const authHeader = request.headers.get('authorization')
  const cronSecret = process.env.CRON_SECRET
  if (!cronSecret) { console.error('CRON_SECRET not configured'); return false }
  if (!authHeader) return false
  return authHeader.replace('Bearer ', '') === cronSecret
}

export async function POST(request: NextRequest) {
  if (!verifyCronSecret(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const serviceClient = createServiceClient()
    const now = new Date().toISOString()

    // Find expired subscriptions
    const { data: expiredSubs } = await serviceClient
      .from('user_subscription')
      .select('id, user_id, plan_key')
      .eq('status', 'active')
      .lt('expires_at', now)

    let expiredCount = 0
    for (const sub of expiredSubs || []) {
      // Update subscription status to expired
      await serviceClient
        .from('user_subscription')
        .update({ status: 'expired' })
        .eq('id', sub.id)

      // Optionally: Send notification to user about expiration
      // await sendExpirationNotification(sub.user_id)

      expiredCount++
    }

    // Find subscriptions expiring in 3 days (for reminder)
    const threeDaysFromNow = new Date()
    threeDaysFromNow.setDate(threeDaysFromNow.getDate() + 3)
    
    const { data: expiringSoon } = await serviceClient
      .from('user_subscription')
      .select('id, user_id, plan_key, expires_at')
      .eq('status', 'active')
      .gt('expires_at', now)
      .lt('expires_at', threeDaysFromNow.toISOString())

    // TODO: Send reminder notifications for expiring subscriptions

    return NextResponse.json({ 
      success: true, 
      expired: expiredCount,
      expiringSoon: expiringSoon?.length || 0,
    })
  } catch (error) {
    console.error('Process subscriptions cron error:', error)
    return NextResponse.json({ success: false, error: 'Failed to process subscriptions' }, { status: 500 })
  }
}
