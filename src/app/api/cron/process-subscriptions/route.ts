import { NextRequest, NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase/server'
import { verifyCronSecret } from '@/lib/middleware/cron-auth'
import { sendNotificationToUser } from '@/lib/notifications/service'

export const dynamic = 'force-dynamic'

export async function POST(request: NextRequest) {
  if (!verifyCronSecret(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const serviceClient = createServiceClient()
    const now = new Date().toISOString()
    const results = {
      expired: 0,
      expiredNotified: 0,
      expiringSoon: 0,
      remindersSent: 0,
      errors: [] as string[],
    }

    // Find expired subscriptions
    const { data: expiredSubs } = await serviceClient
      .from('user_subscription')
      .select('id, user_id, plan_key')
      .eq('status', 'active')
      .lt('expires_at', now)

    for (const sub of expiredSubs || []) {
      // Update subscription status to expired
      await serviceClient
        .from('user_subscription')
        .update({ status: 'expired' })
        .eq('id', sub.id)

      results.expired++

      // Send expiration notification
      try {
        const planName = sub.plan_key.charAt(0).toUpperCase() + sub.plan_key.slice(1)
        await sendNotificationToUser(
          sub.user_id,
          {
            title: '⚠️ Subscription Expired',
            body: `Your ${planName} subscription has expired. Renew now to continue enjoying premium features.`,
            icon: '/icons/icon-192x192.png',
            url: '/subscription',
          },
          'both' // Send both push and email
        )
        results.expiredNotified++
      } catch (err) {
        results.errors.push(`Failed to notify user ${sub.user_id} about expiration`)
      }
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

    results.expiringSoon = expiringSoon?.length || 0

    // Check if we've already sent a reminder today (prevent duplicate notifications)
    const today = new Date().toISOString().split('T')[0]
    
    for (const sub of expiringSoon || []) {
      // Check if reminder was already sent today
      const { data: existingNotif } = await serviceClient
        .from('notification_log')
        .select('id')
        .eq('user_id', sub.user_id)
        .like('title', '%Subscription Expiring%')
        .gte('created_at', `${today}T00:00:00`)
        .limit(1)
        .single()

      if (existingNotif) {
        continue // Already sent reminder today
      }

      try {
        const expiresAt = new Date(sub.expires_at)
        const daysLeft = Math.ceil((expiresAt.getTime() - Date.now()) / (1000 * 60 * 60 * 24))
        const planName = sub.plan_key.charAt(0).toUpperCase() + sub.plan_key.slice(1)
        
        await sendNotificationToUser(
          sub.user_id,
          {
            title: '⏰ Subscription Expiring Soon',
            body: `Your ${planName} subscription expires in ${daysLeft} day${daysLeft !== 1 ? 's' : ''}. Renew now to keep your premium features.`,
            icon: '/icons/icon-192x192.png',
            url: '/subscription',
          },
          'both'
        )
        results.remindersSent++
      } catch (err) {
        results.errors.push(`Failed to send reminder to user ${sub.user_id}`)
      }
    }

    return NextResponse.json({ 
      success: true, 
      ...results,
    })
  } catch (error) {
    console.error('Process subscriptions cron error:', error)
    return NextResponse.json({ success: false, error: 'Failed to process subscriptions' }, { status: 500 })
  }
}
