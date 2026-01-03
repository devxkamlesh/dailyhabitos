/**
 * Admin Security Stats API
 * GET /api/admin/security/stats - Get security statistics
 */

export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { validateAdminAuth } from '@/lib/middleware/admin-auth'

function getServiceClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } }
  )
}

export async function GET(request: NextRequest) {
  try {
    const authResult = await validateAdminAuth(request)
    if (!authResult.success) {
      return NextResponse.json({ success: false, error: authResult.error }, { status: authResult.status || 401 })
    }

    const supabase = getServiceClient()
    
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    const startOfDay = today.toISOString()
    
    const weekAgo = new Date()
    weekAgo.setDate(weekAgo.getDate() - 7)
    const startOfWeek = weekAgo.toISOString()

    const yesterdayStart = new Date(today)
    yesterdayStart.setDate(yesterdayStart.getDate() - 1)
    const yesterdayEnd = today.toISOString()

    // Initialize stats
    const stats = {
      failedLoginsToday: 0,
      failedLoginsWeek: 0,
      failedLoginsYesterday: 0,
      activeSessionsCount: 0,
      lockedAccountsCount: 0,
      rateLimitedIPs: 0,
      suspiciousActivities: 0,
      trend: 'stable' as 'up' | 'down' | 'stable',
    }

    // Try to get failed logins from security_audit_log or audit_log
    try {
      // Today's failed logins
      const { count: todayFailed } = await supabase
        .from('audit_log')
        .select('*', { count: 'exact', head: true })
        .eq('action', 'admin_auth_attempt')
        .gte('created_at', startOfDay)
        .contains('metadata', { success: false })

      stats.failedLoginsToday = todayFailed || 0

      // Week's failed logins
      const { count: weekFailed } = await supabase
        .from('audit_log')
        .select('*', { count: 'exact', head: true })
        .eq('action', 'admin_auth_attempt')
        .gte('created_at', startOfWeek)
        .contains('metadata', { success: false })

      stats.failedLoginsWeek = weekFailed || 0

      // Yesterday's failed logins for trend
      const { count: yesterdayFailed } = await supabase
        .from('audit_log')
        .select('*', { count: 'exact', head: true })
        .eq('action', 'admin_auth_attempt')
        .gte('created_at', yesterdayStart.toISOString())
        .lt('created_at', yesterdayEnd)
        .contains('metadata', { success: false })

      stats.failedLoginsYesterday = yesterdayFailed || 0

      // Calculate trend
      if (stats.failedLoginsToday > stats.failedLoginsYesterday * 1.2) {
        stats.trend = 'up'
      } else if (stats.failedLoginsToday < stats.failedLoginsYesterday * 0.8) {
        stats.trend = 'down'
      }
    } catch (e) {
      console.error('Failed to get login stats:', e)
    }

    // Get locked accounts count
    try {
      const { count: locked } = await supabase
        .from('user')
        .select('*', { count: 'exact', head: true })
        .eq('is_banned', true)

      stats.lockedAccountsCount = locked || 0
    } catch (e) {
      // is_banned column might not exist
    }

    // Get rate limited IPs (from rate_limit_bucket)
    try {
      const { count: rateLimited } = await supabase
        .from('rate_limit_bucket')
        .select('*', { count: 'exact', head: true })
        .eq('tokens', 0)
        .gt('expires_at', new Date().toISOString())

      stats.rateLimitedIPs = rateLimited || 0
    } catch (e) {
      // Table might not exist
    }

    // Get suspicious activities count
    try {
      const { count: suspicious } = await supabase
        .from('audit_log')
        .select('*', { count: 'exact', head: true })
        .in('action', ['suspicious_activity', 'permission_denied', 'rate_limit_exceeded'])
        .gte('created_at', startOfWeek)

      stats.suspiciousActivities = suspicious || 0
    } catch (e) {
      // Ignore
    }

    // Estimate active sessions (users active in last hour)
    try {
      const hourAgo = new Date()
      hourAgo.setHours(hourAgo.getHours() - 1)
      
      const { count: activeSessions } = await supabase
        .from('api_logs')
        .select('user_id', { count: 'exact', head: true })
        .gte('created_at', hourAgo.toISOString())
        .not('user_id', 'is', null)

      stats.activeSessionsCount = activeSessions || 0
    } catch (e) {
      // api_logs might not exist
    }

    return NextResponse.json({ success: true, data: stats })
  } catch (error) {
    console.error('Security stats error:', error)
    return NextResponse.json({ success: false, error: 'Failed to fetch security stats' }, { status: 500 })
  }
}
