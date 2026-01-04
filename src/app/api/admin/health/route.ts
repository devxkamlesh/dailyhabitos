import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createServiceClient } from '@/lib/supabase/server'

export const dynamic = 'force-dynamic'

export async function GET() {
  const startTime = Date.now()
  
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })

    const serviceClient = createServiceClient()
    
    // Check admin role
    const { data: role } = await serviceClient
      .from('user_admin_role')
      .select('role_key')
      .eq('user_id', user.id)
      .single()
    
    if (!role || !['super_admin', 'admin'].includes(role.role_key)) {
      return NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 })
    }

    const checks: Record<string, { status: 'healthy' | 'degraded' | 'down'; latency: number; message?: string }> = {}

    // Database check
    const dbStart = Date.now()
    try {
      const { error } = await serviceClient.from('user').select('id', { count: 'exact', head: true })
      checks.database = {
        status: error ? 'down' : 'healthy',
        latency: Date.now() - dbStart,
        message: error?.message
      }
    } catch (e) {
      checks.database = { status: 'down', latency: Date.now() - dbStart, message: String(e) }
    }

    // Auth check
    const authStart = Date.now()
    try {
      const { error } = await supabase.auth.getUser()
      checks.auth = {
        status: error ? 'degraded' : 'healthy',
        latency: Date.now() - authStart,
        message: error?.message
      }
    } catch (e) {
      checks.auth = { status: 'down', latency: Date.now() - authStart, message: String(e) }
    }

    // API check (self)
    checks.api = {
      status: 'healthy',
      latency: Date.now() - startTime
    }

    // Get API logs stats for metrics
    const now = new Date()
    const oneHourAgo = new Date(now.getTime() - 60 * 60 * 1000)
    const oneDayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000)

    let metrics = {
      requestsLastHour: 0,
      requestsLast24h: 0,
      errorsLastHour: 0,
      avgResponseTime: 0,
      errorRate: 0,
    }

    try {
      // Last hour stats
      const { data: hourLogs } = await serviceClient
        .from('api_logs')
        .select('status_code, response_time')
        .gte('created_at', oneHourAgo.toISOString())

      if (hourLogs) {
        metrics.requestsLastHour = hourLogs.length
        metrics.errorsLastHour = hourLogs.filter(l => l.status_code >= 400).length
        metrics.avgResponseTime = hourLogs.length > 0 
          ? Math.round(hourLogs.reduce((s, l) => s + (l.response_time || 0), 0) / hourLogs.length)
          : 0
        metrics.errorRate = hourLogs.length > 0 
          ? Math.round((metrics.errorsLastHour / hourLogs.length) * 10000) / 100
          : 0
      }

      // Last 24h count
      const { count } = await serviceClient
        .from('api_logs')
        .select('*', { count: 'exact', head: true })
        .gte('created_at', oneDayAgo.toISOString())
      
      metrics.requestsLast24h = count || 0
    } catch (e) {
      console.error('Failed to get API metrics:', e)
    }

    // Get user stats
    let userStats = { total: 0, activeToday: 0, newThisWeek: 0 }
    try {
      const { count: totalUsers } = await serviceClient
        .from('user')
        .select('*', { count: 'exact', head: true })
      
      userStats.total = totalUsers || 0

      const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)
      const { count: newUsers } = await serviceClient
        .from('user')
        .select('*', { count: 'exact', head: true })
        .gte('created_at', weekAgo.toISOString())
      
      userStats.newThisWeek = newUsers || 0
    } catch (e) {
      console.error('Failed to get user stats:', e)
    }

    // Determine overall status
    const statuses = Object.values(checks).map(c => c.status)
    let overall: 'healthy' | 'degraded' | 'down' = 'healthy'
    if (statuses.includes('down')) overall = 'down'
    else if (statuses.includes('degraded')) overall = 'degraded'

    return NextResponse.json({
      success: true,
      data: {
        overall,
        checks,
        metrics,
        userStats,
        timestamp: new Date().toISOString(),
        responseTime: Date.now() - startTime
      }
    })
  } catch (error) {
    console.error('Health check error:', error)
    return NextResponse.json({ 
      success: false, 
      error: 'Health check failed',
      data: {
        overall: 'down',
        checks: {},
        timestamp: new Date().toISOString(),
        responseTime: Date.now() - startTime
      }
    }, { status: 500 })
  }
}
