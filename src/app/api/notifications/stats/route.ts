/**
 * Notification Queue Stats API
 * GET /api/notifications/stats - Get user's notification queue stats
 */

export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from 'next/server'
import { validateAuth } from '@/lib/middleware/auth'
import { createServiceClient } from '@/lib/supabase/server'

export async function GET(req: NextRequest) {
  try {
    const authResult = await validateAuth(req)
    if (!authResult.success || !authResult.context) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const supabase = createServiceClient()
    const userId = authResult.context.userId

    // Get queue stats for this user
    const [pendingResult, sentResult, failedResult] = await Promise.all([
      supabase
        .from('notification_queue')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', userId)
        .eq('status', 'pending'),
      supabase
        .from('notification_log')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', userId)
        .eq('status', 'delivered'),
      supabase
        .from('notification_log')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', userId)
        .eq('status', 'failed'),
    ])

    return NextResponse.json({
      pending: pendingResult.count || 0,
      sent: sentResult.count || 0,
      failed: failedResult.count || 0,
    })
  } catch (error) {
    console.error('Notification stats error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
