/**
 * Admin Dashboard Recent Activity API
 * GET /api/admin/dashboard/activity
 */

export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { validateAdminAuth } from '@/lib/middleware/admin-auth'

export async function GET(request: NextRequest) {
  try {
    const authResult = await validateAdminAuth(request)
    if (!authResult.success) {
      return NextResponse.json({ success: false, error: authResult.error }, { status: 401 })
    }

    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!,
      { auth: { autoRefreshToken: false, persistSession: false } }
    )

    // Get recent signups
    const { data: recentUsers } = await supabase
      .from('user')
      .select('id, email, created_at')
      .order('created_at', { ascending: false })
      .limit(3)

    // Get recent orders
    const { data: recentOrders } = await supabase
      .from('payment_order')
      .select('id, amount, status, plan_key, created_at')
      .order('created_at', { ascending: false })
      .limit(3)

    // Get recent subscriptions
    const { data: recentSubs } = await supabase
      .from('user_subscription')
      .select('id, plan_key, status, created_at')
      .eq('status', 'active')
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

    // Add orders
    recentOrders?.forEach(order => {
      activity.push({
        id: `order-${order.id}`,
        type: 'order',
        message: `Order ${order.status}: ₹${order.amount} (${order.plan_key})`,
        time: formatTime(order.created_at),
        color: order.status === 'paid' ? 'bg-green-500/20' : 'bg-yellow-500/20',
      })
    })

    // Add subscriptions
    recentSubs?.forEach(sub => {
      activity.push({
        id: `sub-${sub.id}`,
        type: 'subscription',
        message: `New ${sub.plan_key} subscription activated`,
        time: formatTime(sub.created_at),
        color: 'bg-purple-500/20',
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
