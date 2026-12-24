/**
 * Admin Dashboard Recent Activity API
 * GET /api/admin/dashboard/activity
 */

export const dynamic = 'force-dynamic'

import { getServiceClient } from '@/lib/db/server'
import { NextRequest, NextResponse } from 'next/server'
import { validateAdminAuth } from '@/lib/middleware/admin-auth'

export async function GET(request: NextRequest) {
  try {
    const authResult = await validateAdminAuth(request)
    if (!authResult.success) {
      return NextResponse.json({ success: false, error: authResult.error }, { status: 401 })
    }

    const supabase = getServiceClient()

    // Get recent signups
    const { data: recentUsers } = await supabase
      .from('user')
      .select('id, email, created_at')
      .order('created_at', { ascending: false })
      .limit(3)

    const formatTime = (date: string) => {
      const d = new Date(date)
      const now = new Date()
      const diff = now.getTime() - d.getTime()
      const mins = Math.floor(diff / 60000)
      if (mins < 1) return 'Just now'
      if (mins < 60) return `${mins}m ago`
      const hours = Math.floor(mins / 60)
      if (hours < 24) return `${hours}h ago`
      return `${Math.floor(hours / 24)}d ago`
    }

    const activity: Array<{
      id: string
      type: string
      message: string
      time: string
      color: string
    }> = []

    // Add user signups
    recentUsers?.forEach(user => {
      activity.push({
        id: `user-${user.id}`,
        type: 'user_signup',
        message: `New user signed up: ${user.email?.split('@')[0]}***`,
        time: formatTime(user.created_at),
        color: 'bg-blue-500/20',
      })
    })

    // Sort by time (most recent first)
    activity.sort((a, b) => {
      const timeA = a.time.includes('Just') ? 0 : parseInt(a.time)
      const timeB = b.time.includes('Just') ? 0 : parseInt(b.time)
      return timeA - timeB
    })

    return NextResponse.json({ success: true, data: activity.slice(0, 10) })
  } catch (error) {
    console.error('Dashboard activity error:', error)
    return NextResponse.json({ success: false, error: 'Failed to fetch activity' }, { status: 500 })
  }
}
