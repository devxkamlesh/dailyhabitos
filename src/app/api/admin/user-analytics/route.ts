import { NextRequest, NextResponse } from 'next/server'
import { createClient, createServiceClient } from '@/lib/supabase/server'

export const dynamic = 'force-dynamic'

interface DailyStats {
  date: string
  activeUsers: number
  pageviews: number
  sessions: number
  avgSessionDuration: number
  events: {
    pageview: number
    interval: number
    focus: number
    activity: number
    unload: number
  }
}

export async function GET(request: NextRequest) {
  try {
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

    // Get query params
    const { searchParams } = new URL(request.url)
    const range = searchParams.get('range') || '7d' // 7d, 30d, 90d, 1y, 5y, custom
    const startDate = searchParams.get('start')
    const endDate = searchParams.get('end')

    // Calculate date range
    let fromDate: Date
    let toDate = new Date()
    
    switch (range) {
      case '7d':
        fromDate = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)
        break
      case '30d':
        fromDate = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
        break
      case '90d':
        fromDate = new Date(Date.now() - 90 * 24 * 60 * 60 * 1000)
        break
      case '1y':
        fromDate = new Date(Date.now() - 365 * 24 * 60 * 60 * 1000)
        break
      case '5y':
        fromDate = new Date(Date.now() - 5 * 365 * 24 * 60 * 60 * 1000)
        break
      case 'custom':
        fromDate = startDate ? new Date(startDate) : new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
        toDate = endDate ? new Date(endDate) : new Date()
        break
      default:
        fromDate = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)
    }

    // Fetch heartbeat logs
    const { data: logs } = await serviceClient
      .from('api_logs')
      .select('user_id, path, created_at, error_message, ip_address')
      .eq('method', 'HEARTBEAT')
      .gte('created_at', fromDate.toISOString())
      .lte('created_at', toDate.toISOString())
      .order('created_at', { ascending: true })

    // Also get all API logs for total activity
    const { data: allLogs } = await serviceClient
      .from('api_logs')
      .select('user_id, method, path, created_at, status_code')
      .gte('created_at', fromDate.toISOString())
      .lte('created_at', toDate.toISOString())
      .order('created_at', { ascending: true })

    // Group by day
    const dailyData: Record<string, DailyStats> = {}
    const dayMs = 24 * 60 * 60 * 1000

    // Initialize all days in range
    for (let d = new Date(fromDate); d <= toDate; d = new Date(d.getTime() + dayMs)) {
      const dateKey = d.toISOString().split('T')[0]
      dailyData[dateKey] = {
        date: dateKey,
        activeUsers: 0,
        pageviews: 0,
        sessions: 0,
        avgSessionDuration: 0,
        events: { pageview: 0, interval: 0, focus: 0, activity: 0, unload: 0 }
      }
    }

    // Process heartbeat logs
    const dailyUsers: Record<string, Set<string>> = {}
    const dailySessions: Record<string, Set<string>> = {}

    for (const log of logs || []) {
      const dateKey = new Date(log.created_at).toISOString().split('T')[0]
      if (!dailyData[dateKey]) continue

      // Track unique users
      if (!dailyUsers[dateKey]) dailyUsers[dateKey] = new Set()
      if (log.user_id) dailyUsers[dateKey].add(log.user_id)

      // Track sessions (user + hour combination)
      const hour = new Date(log.created_at).getHours()
      const sessionKey = `${log.user_id}-${hour}`
      if (!dailySessions[dateKey]) dailySessions[dateKey] = new Set()
      dailySessions[dateKey].add(sessionKey)

      // Count events by reason
      const reason = (log.error_message || 'interval') as keyof DailyStats['events']
      if (dailyData[dateKey].events[reason] !== undefined) {
        dailyData[dateKey].events[reason]++
      }

      // Count pageviews
      if (reason === 'pageview') {
        dailyData[dateKey].pageviews++
      }
    }

    // Update daily stats
    for (const dateKey of Object.keys(dailyData)) {
      dailyData[dateKey].activeUsers = dailyUsers[dateKey]?.size || 0
      dailyData[dateKey].sessions = dailySessions[dateKey]?.size || 0
    }

    // Calculate totals
    const totalActiveUsers = new Set((logs || []).map(l => l.user_id).filter(Boolean)).size
    const totalPageviews = (logs || []).filter(l => l.error_message === 'pageview').length
    const totalSessions = Object.values(dailySessions).reduce((sum, set) => sum + set.size, 0)
    const totalEvents = (logs || []).length

    // Event breakdown
    const eventBreakdown = {
      pageview: (logs || []).filter(l => l.error_message === 'pageview').length,
      interval: (logs || []).filter(l => l.error_message === 'interval').length,
      focus: (logs || []).filter(l => l.error_message === 'focus').length,
      activity: (logs || []).filter(l => l.error_message === 'activity').length,
      unload: (logs || []).filter(l => l.error_message === 'unload').length,
    }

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

    // API stats from all logs
    const apiStats = {
      totalRequests: (allLogs || []).length,
      successRate: (allLogs || []).length > 0 
        ? Math.round(((allLogs || []).filter(l => l.status_code < 400).length / (allLogs || []).length) * 100)
        : 0,
      methodBreakdown: {
        GET: (allLogs || []).filter(l => l.method === 'GET').length,
        POST: (allLogs || []).filter(l => l.method === 'POST').length,
        PUT: (allLogs || []).filter(l => l.method === 'PUT').length,
        PATCH: (allLogs || []).filter(l => l.method === 'PATCH').length,
        DELETE: (allLogs || []).filter(l => l.method === 'DELETE').length,
        HEARTBEAT: (allLogs || []).filter(l => l.method === 'HEARTBEAT').length,
      }
    }

    return NextResponse.json({
      success: true,
      data: {
        range,
        fromDate: fromDate.toISOString(),
        toDate: toDate.toISOString(),
        summary: {
          totalActiveUsers,
          totalPageviews,
          totalSessions,
          totalEvents,
          avgDailyUsers: Math.round(totalActiveUsers / Object.keys(dailyData).length) || 0,
        },
        eventBreakdown,
        topPages,
        apiStats,
        dailyData: Object.values(dailyData).sort((a, b) => a.date.localeCompare(b.date)),
      }
    })
  } catch (error) {
    console.error('User analytics error:', error)
    return NextResponse.json({ success: false, error: 'Failed to fetch analytics' }, { status: 500 })
  }
}
