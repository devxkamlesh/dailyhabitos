/**
 * Admin Dashboard Metrics API
 * GET /api/admin/dashboard/metrics
 */

export const dynamic = 'force-dynamic'

import { getServiceClient } from '@/lib/db/server'
import { NextRequest, NextResponse } from 'next/server'
import { validateAdminAuth } from '@/lib/middleware/admin-auth'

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
    

    // Initialize metrics with defaults
    type HealthStatus = 'healthy' | 'degraded' | 'down'
    const metrics = {
      users: { total: 0, activeToday: 0, newThisWeek: 0, bannedUsers: 0, trend: 0 },
      habits: { total: 0, completionsToday: 0, completionsThisWeek: 0, avgCompletionRate: 0, trend: 0 },
      engagement: { dailyActiveUsers: 0, weeklyActiveUsers: 0, avgSessionDuration: 0, focusSessionsToday: 0 },
      system: { apiHealth: 'healthy' as HealthStatus, dbHealth: 'healthy' as HealthStatus, errorRate: 0, avgResponseTime: 0 },
      moderation: { pendingReports: 0, pendingContacts: 0, pendingFeedback: 0 },
    }

    // Users
    const { count: totalUsers } = await supabase.from('user').select('*', { count: 'exact', head: true })
    metrics.users.total = totalUsers || 0

    const { count: newUsers } = await supabase.from('user').select('*', { count: 'exact', head: true })
      .gte('created_at', startOfWeek)
    metrics.users.newThisWeek = newUsers || 0

    // Banned users
    try {
      const { count: bannedUsers } = await supabase.from('user').select('*', { count: 'exact', head: true })
        .eq('is_banned', true)
      metrics.users.bannedUsers = bannedUsers || 0
    } catch { /* is_banned column might not exist */ }

    // Habits
    const { count: totalHabits } = await supabase.from('habit').select('*', { count: 'exact', head: true })
    metrics.habits.total = totalHabits || 0

    const { count: completionsToday } = await supabase.from('habit_completion').select('*', { count: 'exact', head: true })
      .gte('completion_date', startOfDay.split('T')[0])
    metrics.habits.completionsToday = completionsToday || 0

    const { count: completionsWeek } = await supabase.from('habit_completion').select('*', { count: 'exact', head: true })
      .gte('completion_date', startOfWeek.split('T')[0])
    metrics.habits.completionsThisWeek = completionsWeek || 0

    // Engagement
    try {
      const { count: activeToday } = await supabase.from('api_logs').select('user_id', { count: 'exact', head: true })
        .gte('created_at', startOfDay).not('user_id', 'is', null)
      metrics.users.activeToday = activeToday || 0
      metrics.engagement.dailyActiveUsers = activeToday || 0
    } catch { /* api_logs might not exist */ }

    const { count: focusToday } = await supabase.from('focus_session').select('*', { count: 'exact', head: true })
      .gte('started_at', startOfDay)
    metrics.engagement.focusSessionsToday = focusToday || 0

    // System health
    try {
      const { count: totalLogs } = await supabase.from('api_logs').select('*', { count: 'exact', head: true })
        .gte('created_at', startOfDay)
      const { count: errorLogs } = await supabase.from('api_logs').select('*', { count: 'exact', head: true })
        .gte('created_at', startOfDay).gte('status_code', 400)
      
      if (totalLogs && totalLogs > 0) {
        metrics.system.errorRate = ((errorLogs || 0) / totalLogs) * 100
      }

      const { data: responseTimes } = await supabase.from('api_logs').select('response_time')
        .gte('created_at', startOfDay).not('response_time', 'is', null).limit(100)
      
      if (responseTimes && responseTimes.length > 0) {
        metrics.system.avgResponseTime = Math.round(
          responseTimes.reduce((sum, l) => sum + (l.response_time || 0), 0) / responseTimes.length
        )
      }

      metrics.system.apiHealth = metrics.system.errorRate < 5 ? 'healthy' : metrics.system.errorRate < 15 ? 'degraded' : 'down'
    } catch { /* api_logs might not exist */ }

    // Moderation
    try {
      const { count: contacts } = await supabase.from('contact_submission').select('*', { count: 'exact', head: true })
        .eq('status', 'pending')
      metrics.moderation.pendingContacts = contacts || 0
    } catch { /* table might not exist */ }

    try {
      const { count: feedback } = await supabase.from('feature_request').select('*', { count: 'exact', head: true })
        .eq('status', 'pending')
      metrics.moderation.pendingFeedback = feedback || 0
    } catch { /* table might not exist */ }

    return NextResponse.json({ success: true, data: metrics })
  } catch (error) {
    console.error('Dashboard metrics error:', error)
    return NextResponse.json({ success: false, error: 'Failed to fetch metrics' }, { status: 500 })
  }
}
