import { NextRequest, NextResponse } from 'next/server'
import { createClient, createServiceClient } from '@/lib/supabase/server'

export const dynamic = 'force-dynamic'

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ userId: string }> }
) {
  try {
    const { userId } = await params
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    
    if (!user) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })
    }

    const serviceClient = createServiceClient()

    // Check admin
    const { data: role } = await serviceClient
      .from('user_admin_role')
      .select('role_key')
      .eq('user_id', user.id)
      .single()

    if (!role || !['super_admin', 'admin'].includes(role.role_key)) {
      return NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 })
    }

    // Get today's date range
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    const tomorrow = new Date(today)
    tomorrow.setDate(tomorrow.getDate() + 1)

    // Fetch today's heartbeat logs for this user
    const { data: logs } = await serviceClient
      .from('api_logs')
      .select('path, created_at, error_message')
      .eq('method', 'HEARTBEAT')
      .eq('user_id', userId)
      .gte('created_at', today.toISOString())
      .lt('created_at', tomorrow.toISOString())
      .order('created_at', { ascending: false })

    const heartbeats = logs?.length || 0
    const isActiveToday = heartbeats > 0
    const lastSeen = logs?.[0]?.created_at || null

    // Count events by reason
    const events = {
      pageview: 0,
      interval: 0,
      focus: 0,
      activity: 0,
      unload: 0,
    }
    
    for (const log of logs || []) {
      const reason = (log.error_message || 'interval') as keyof typeof events
      if (events[reason] !== undefined) {
        events[reason]++
      }
    }

    // Count pageviews
    const pageviews = events.pageview

    // Count sessions (unique hours)
    const sessionHours = new Set<number>()
    for (const log of logs || []) {
      sessionHours.add(new Date(log.created_at).getHours())
    }
    const sessions = sessionHours.size

    // Top pages
    const pageCounts: Record<string, number> = {}
    for (const log of logs || []) {
      const page = log.path || '/unknown'
      pageCounts[page] = (pageCounts[page] || 0) + 1
    }
    const topPages = Object.entries(pageCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10)
      .map(([page, count]) => ({ page, count }))

    return NextResponse.json({
      success: true,
      data: {
        isActiveToday,
        lastSeen,
        heartbeats,
        pageviews,
        sessions,
        topPages,
        events,
      }
    })
  } catch (error) {
    console.error('User activity error:', error)
    return NextResponse.json({ success: false, error: 'Failed to fetch activity' }, { status: 500 })
  }
}
