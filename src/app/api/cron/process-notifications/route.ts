/**
 * Process Notification Queue Cron Job
 * POST /api/cron/process-notifications
 * Runs every minute, processes pending notifications
 */

export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase/server'
import { sendNotificationToUser } from '@/lib/notifications/service'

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
    const supabase = createServiceClient()
    const now = new Date().toISOString()

    // Get pending notifications (limit 100 per run)
    const { data: queue, error } = await supabase
      .from('notification_queue')
      .select('*')
      .eq('status', 'pending')
      .lte('scheduled_at', now)
      .order('priority', { ascending: false })
      .order('scheduled_at', { ascending: true })
      .limit(100)

    if (error) {
      console.error('Queue query error:', error)
      return NextResponse.json({ error: 'Database error' }, { status: 500 })
    }

    if (!queue?.length) {
      return NextResponse.json({ processed: 0 })
    }

    // Mark as processing
    const queueIds = queue.map(q => q.id)
    await supabase
      .from('notification_queue')
      .update({ status: 'processing' })
      .in('id', queueIds)

    let sent = 0
    let failed = 0

    for (const notification of queue) {
      try {
        const result = await sendNotificationToUser(
          notification.user_id,
          {
            title: notification.title,
            body: notification.body,
            icon: notification.icon,
            url: notification.action_url,
            id: notification.id,
            data: notification.data,
          },
          notification.channel as 'push' | 'email'
        )

        const success = (result.push && result.push > 0) || result.email

        await supabase
          .from('notification_queue')
          .update({
            status: success ? 'sent' : 'failed',
            sent_at: success ? new Date().toISOString() : null,
            error_message: success ? null : 'No active subscriptions',
            retry_count: notification.retry_count + (success ? 0 : 1),
          })
          .eq('id', notification.id)

        if (success) sent++
        else failed++
      } catch (err) {
        console.error('Send notification error:', err)
        await supabase
          .from('notification_queue')
          .update({
            status: 'failed',
            error_message: err instanceof Error ? err.message : 'Unknown error',
            retry_count: notification.retry_count + 1,
          })
          .eq('id', notification.id)
        failed++
      }
    }

    return NextResponse.json({ 
      processed: queue.length,
      sent,
      failed,
    })
  } catch (error) {
    console.error('Process notifications cron error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
