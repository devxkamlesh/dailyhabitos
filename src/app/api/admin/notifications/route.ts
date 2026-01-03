/**
 * Admin Notifications API
 * GET /api/admin/notifications - Get notification stats
 * POST /api/admin/notifications - Send notification to users
 */

export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { createServiceClient } from '@/lib/supabase/server'
import { validateAuth } from '@/lib/middleware/auth'

async function isAdmin(userId: string): Promise<boolean> {
  const supabase = createServiceClient()
  const { data } = await supabase
    .from('user_admin_role')
    .select('role_key')
    .eq('user_id', userId)
    .single()
  return data?.role_key === 'super_admin' || data?.role_key === 'admin'
}

const sendSchema = z.object({
  title: z.string().min(1).max(100),
  body: z.string().min(1).max(500),
  url: z.string().optional(),
  channel: z.enum(['push', 'email', 'both']).default('push'),
  target: z.enum(['all', 'premium', 'free', 'specific']).default('all'),
  userIds: z.array(z.string().uuid()).optional(),
})

export async function GET(req: NextRequest) {
  try {
    const authResult = await validateAuth(req)
    if (!authResult.success || !authResult.context) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    if (!(await isAdmin(authResult.context.userId))) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const supabase = createServiceClient()

    // Get stats
    const [
      { count: totalSubscriptions },
      { count: activeSubscriptions },
      { count: totalSent },
      { count: totalClicked },
      { count: totalFailed },
      { count: queuePending },
      { count: queueProcessing },
    ] = await Promise.all([
      supabase.from('push_subscription').select('*', { count: 'exact', head: true }),
      supabase.from('push_subscription').select('*', { count: 'exact', head: true }).eq('is_active', true),
      supabase.from('notification_log').select('*', { count: 'exact', head: true }).eq('status', 'delivered'),
      supabase.from('notification_log').select('*', { count: 'exact', head: true }).eq('status', 'clicked'),
      supabase.from('notification_log').select('*', { count: 'exact', head: true }).eq('status', 'failed'),
      supabase.from('notification_queue').select('*', { count: 'exact', head: true }).eq('status', 'pending'),
      supabase.from('notification_queue').select('*', { count: 'exact', head: true }).eq('status', 'processing'),
    ])

    // Get recent logs
    const { data: recentLogs } = await supabase
      .from('notification_log')
      .select('id, user_id, channel, title, body, status, error_message, created_at')
      .order('created_at', { ascending: false })
      .limit(50)

    return NextResponse.json({
      stats: {
        totalSubscriptions: totalSubscriptions || 0,
        activeSubscriptions: activeSubscriptions || 0,
        totalSent: totalSent || 0,
        totalClicked: totalClicked || 0,
        totalFailed: totalFailed || 0,
        clickRate: totalSent ? ((totalClicked || 0) / totalSent * 100).toFixed(1) : 0,
        queuePending: queuePending || 0,
        queueProcessing: queueProcessing || 0,
      },
      recentLogs: recentLogs || [],
    })
  } catch (error) {
    console.error('Admin notifications GET error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function POST(req: NextRequest) {
  try {
    const authResult = await validateAuth(req)
    if (!authResult.success || !authResult.context) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    if (!(await isAdmin(authResult.context.userId))) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const body = await req.json()
    const validation = sendSchema.safeParse(body)
    if (!validation.success) {
      return NextResponse.json({ error: 'Invalid request', details: validation.error.errors }, { status: 400 })
    }

    const { title, body: notifBody, url, channel, target, userIds } = validation.data
    const supabase = createServiceClient()

    // Get target users
    let targetUserIds: string[] = []

    if (target === 'specific' && userIds?.length) {
      targetUserIds = userIds
    } else {
      let query = supabase.from('user').select('id')
      
      if (target === 'premium') {
        const { data: premiumUsers } = await supabase
          .from('user_subscription')
          .select('user_id')
          .in('plan_key', ['pro', 'premium'])
          .eq('status', 'active')
        targetUserIds = premiumUsers?.map(u => u.user_id) || []
      } else if (target === 'free') {
        const { data: premiumUsers } = await supabase
          .from('user_subscription')
          .select('user_id')
          .in('plan_key', ['pro', 'premium'])
          .eq('status', 'active')
        const premiumIds = new Set(premiumUsers?.map(u => u.user_id) || [])
        
        const { data: allUsers } = await query
        targetUserIds = allUsers?.filter(u => !premiumIds.has(u.id)).map(u => u.id) || []
      } else {
        const { data: allUsers } = await query
        targetUserIds = allUsers?.map(u => u.id) || []
      }
    }

    if (!targetUserIds.length) {
      return NextResponse.json({ error: 'No target users found' }, { status: 400 })
    }

    // Queue notifications
    const notifications = targetUserIds.map(userId => ({
      user_id: userId,
      title,
      body: notifBody,
      action_url: url || '/dashboard',
      channel: channel === 'both' ? 'push' : channel,
      priority: 'normal' as const,
    }))

    // Insert in batches of 100
    let queued = 0
    for (let i = 0; i < notifications.length; i += 100) {
      const batch = notifications.slice(i, i + 100)
      const { error } = await supabase.from('notification_queue').insert(batch)
      if (!error) queued += batch.length
    }

    // If both channels, also queue email
    if (channel === 'both') {
      const emailNotifications = targetUserIds.map(userId => ({
        user_id: userId,
        title,
        body: notifBody,
        action_url: url || '/dashboard',
        channel: 'email' as const,
        priority: 'normal' as const,
      }))

      for (let i = 0; i < emailNotifications.length; i += 100) {
        const batch = emailNotifications.slice(i, i + 100)
        await supabase.from('notification_queue').insert(batch)
      }
    }

    return NextResponse.json({ 
      success: true, 
      queued,
      target,
      channel,
    })
  } catch (error) {
    console.error('Admin notifications POST error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
