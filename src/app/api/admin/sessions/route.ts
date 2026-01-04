import { NextResponse } from 'next/server'
import { createClient, createServiceClient } from '@/lib/supabase/server'

export const dynamic = 'force-dynamic'

export async function GET() {
  try {
    const supabase = await createClient()
    
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })
    }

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

    // Get ALL users with their profiles
    const { data: allUsers } = await serviceClient
      .from('user')
      .select('id, email, created_at')
      .order('created_at', { ascending: false })

    const { data: profiles } = await serviceClient
      .from('user_profile')
      .select('user_id, display_name, avatar_url')

    // Get recent API activity for session tracking (last 30 min)
    const thirtyMinutesAgo = new Date(Date.now() - 30 * 60 * 1000).toISOString()
    
    const { data: recentActivity } = await serviceClient
      .from('api_logs')
      .select('user_id, path, user_agent, ip_address, created_at, method, error_message')
      .gte('created_at', thirtyMinutesAgo)
      .not('user_id', 'is', null)
      .order('created_at', { ascending: false })
      .limit(1000) // Limit for performance

    // Build activity map from logs
    const userActivityMap = new Map<string, {
      last_active: string
      current_page: string
      ip_address: string
      user_agent: string
      session_start: string
      last_event: string // Track the last event type (pageview, interval, focus, activity, unload)
    }>()

    for (const log of recentActivity || []) {
      if (!log.user_id) continue
      
      if (!userActivityMap.has(log.user_id)) {
        userActivityMap.set(log.user_id, {
          last_active: log.created_at,
          current_page: log.path || '/dashboard',
          ip_address: log.ip_address || 'Unknown',
          user_agent: log.user_agent || '',
          session_start: log.created_at,
          last_event: log.error_message || 'interval', // error_message stores the heartbeat reason
        })
      } else {
        const existing = userActivityMap.get(log.user_id)!
        if (new Date(log.created_at) < new Date(existing.session_start)) {
          existing.session_start = log.created_at
        }
      }
    }

    // Build activity timeline for graph (last 30 minutes, 1-minute buckets)
    const activityTimeline: { minute: number; count: number; users: number }[] = []
    const now = Date.now()
    
    for (let i = 29; i >= 0; i--) {
      const bucketStart = now - (i + 1) * 60 * 1000
      const bucketEnd = now - i * 60 * 1000
      
      const logsInBucket = (recentActivity || []).filter(log => {
        const logTime = new Date(log.created_at).getTime()
        return logTime >= bucketStart && logTime < bucketEnd
      })
      
      const uniqueUsers = new Set(logsInBucket.map(l => l.user_id)).size
      
      activityTimeline.push({
        minute: i,
        count: logsInBucket.length,
        users: uniqueUsers,
      })
    }

    const profileMap = new Map(profiles?.map(p => [p.user_id, p]) || [])

    // Build sessions for ALL users
    const sessions = (allUsers || []).map(userData => {
      const activity = userActivityMap.get(userData.id)
      const profile = profileMap.get(userData.id)
      const ua = (activity?.user_agent || '').toLowerCase()
      
      // Parse user agent
      const isMobile = /mobile|android|iphone|ipad/i.test(ua)
      const isTablet = /tablet|ipad/i.test(ua)
      const device_type = isTablet ? 'tablet' : isMobile ? 'mobile' : 'desktop'
      
      let browser = 'Unknown'
      if (ua.includes('chrome') && !ua.includes('edg')) browser = 'Chrome'
      else if (ua.includes('firefox')) browser = 'Firefox'
      else if (ua.includes('safari') && !ua.includes('chrome')) browser = 'Safari'
      else if (ua.includes('edg')) browser = 'Edge'
      
      let os = 'Unknown'
      if (ua.includes('windows')) os = 'Windows'
      else if (ua.includes('mac')) os = 'macOS'
      else if (ua.includes('linux')) os = 'Linux'
      else if (ua.includes('android')) os = 'Android'
      else if (ua.includes('iphone') || ua.includes('ipad')) os = 'iOS'

      // Determine online status based on last event and time
      // - Online: active in last 5 min AND last event is NOT 'unload'
      // - Idle: active in 5-30 min AND last event is NOT 'unload' (tab still open)
      // - Offline: last event is 'unload' OR no activity in 30 min
      let is_online = false
      let is_idle = false
      let last_active = userData.created_at
      
      if (activity) {
        const lastActiveTime = new Date(activity.last_active).getTime()
        const fiveMinutesAgo = Date.now() - 5 * 60 * 1000
        const thirtyMinutesAgoTime = Date.now() - 30 * 60 * 1000
        
        // If last event was 'unload', user closed the tab - they're offline
        const tabClosed = activity.last_event === 'unload'
        
        if (tabClosed) {
          // Tab was closed - user is offline
          is_online = false
          is_idle = false
        } else if (lastActiveTime > fiveMinutesAgo) {
          // Active in last 5 min and tab not closed - online
          is_online = true
          is_idle = false
        } else if (lastActiveTime > thirtyMinutesAgoTime) {
          // Active in 5-30 min and tab not closed - idle (tab still open)
          is_online = false
          is_idle = true
        }
        
        last_active = activity.last_active
      }

      return {
        id: userData.id,
        user_id: userData.id,
        display_name: profile?.display_name || 'User',
        email: userData.email || '',
        avatar_url: profile?.avatar_url || null,
        device_type,
        browser,
        os,
        ip_address: activity?.ip_address || 'N/A',
        country: null,
        city: null,
        last_active,
        current_page: activity?.current_page || '/dashboard',
        session_start: activity?.session_start || userData.created_at,
        is_online,
        is_idle,
        has_activity: !!activity,
        last_event: activity?.last_event || null,
      }
    })

    // Sort: online users first, then idle, then by last active
    sessions.sort((a, b) => {
      if (a.is_online && !b.is_online) return -1
      if (!a.is_online && b.is_online) return 1
      if (a.is_idle && !b.is_idle) return -1
      if (!a.is_idle && b.is_idle) return 1
      return new Date(b.last_active).getTime() - new Date(a.last_active).getTime()
    })

    // Calculate stats
    const onlineCount = sessions.filter(s => s.is_online).length
    const idleCount = sessions.filter(s => s.is_idle).length
    const activeCount = sessions.filter(s => s.has_activity).length
    const stats = {
      totalActive: activeCount,
      totalUsers: sessions.length,
      desktop: sessions.filter(s => s.has_activity && s.device_type === 'desktop').length,
      mobile: sessions.filter(s => s.has_activity && s.device_type === 'mobile').length,
      tablet: sessions.filter(s => s.has_activity && s.device_type === 'tablet').length,
      avgSessionDuration: activeCount > 0 
        ? Math.round(sessions.filter(s => s.has_activity).reduce((sum, s) => {
            return sum + (Date.now() - new Date(s.session_start).getTime()) / 60000
          }, 0) / activeCount)
        : 0,
      peakToday: onlineCount,
      countries: 1,
      onlineNow: onlineCount,
      idleNow: idleCount,
    }

    return NextResponse.json({ 
      success: true, 
      data: { 
        sessions, 
        stats,
        activityTimeline,
      } 
    })
  } catch (error) {
    console.error('Failed to fetch sessions:', error)
    return NextResponse.json({ success: false, error: 'Failed to fetch sessions' }, { status: 500 })
  }
}
