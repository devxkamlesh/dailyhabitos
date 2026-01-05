/**
 * User Hub Analytics API
 * GET /api/admin/user-hub/analytics - Get detailed analytics
 */

import { NextRequest, NextResponse } from 'next/server'
import { validateAdminAuth } from '@/lib/middleware/admin-auth'
import { createClient } from '@supabase/supabase-js'

export const dynamic = 'force-dynamic'

function getServiceClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } }
  )
}

export async function GET(request: NextRequest) {
  const authResult = await validateAdminAuth(request)
  if (!authResult.success) {
    return NextResponse.json({ success: false, error: authResult.error }, { status: authResult.status || 401 })
  }

  try {
    const supabase = getServiceClient()
    const now = new Date()
    const thisWeekStart = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000).toISOString()
    const lastWeekStart = new Date(now.getTime() - 14 * 24 * 60 * 60 * 1000).toISOString()
    const thisMonthStart = new Date(now.getFullYear(), now.getMonth(), 1).toISOString()
    const lastMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1).toISOString()
    const lastMonthEnd = new Date(now.getFullYear(), now.getMonth(), 0).toISOString()

    // Get user counts
    const [totalUsers, thisWeekUsers, lastWeekUsers, thisMonthUsers, lastMonthUsers] = await Promise.all([
      supabase.from('user').select('id', { count: 'exact', head: true }),
      supabase.from('user').select('id', { count: 'exact', head: true }).gte('created_at', thisWeekStart),
      supabase.from('user').select('id', { count: 'exact', head: true }).gte('created_at', lastWeekStart).lt('created_at', thisWeekStart),
      supabase.from('user').select('id', { count: 'exact', head: true }).gte('created_at', thisMonthStart),
      supabase.from('user').select('id', { count: 'exact', head: true }).gte('created_at', lastMonthStart).lt('created_at', lastMonthEnd),
    ])

    // Get subscription counts
    const { data: subs } = await supabase
      .from('user_subscription')
      .select('plan_key')
      .eq('status', 'active')

    const planCounts = { free: 0, pro: 0, premium: 0 }
    const subUserIds = new Set<string>()
    for (const sub of (subs || [])) {
      if (sub.plan_key === 'pro') planCounts.pro++
      else if (sub.plan_key === 'premium' || sub.plan_key === 'max') planCounts.premium++
    }
    planCounts.free = (totalUsers.count || 0) - planCounts.pro - planCounts.premium

    // Get streak stats
    const { data: streaks } = await supabase
      .from('habit_streak')
      .select('current_streak, longest_streak')

    let totalStreak = 0
    let maxStreak = 0
    let usersWithStreak = 0
    const streakUsers = new Set<string>()
    
    for (const s of (streaks || [])) {
      if (s.current_streak > 0) {
        totalStreak += s.current_streak
        usersWithStreak++
      }
      if (s.longest_streak > maxStreak) {
        maxStreak = s.longest_streak
      }
    }

    const avgStreak = usersWithStreak > 0 ? Math.round(totalStreak / usersWithStreak) : 0

    // Calculate growth
    const thisWeekCount = thisWeekUsers.count || 0
    const lastWeekCount = lastWeekUsers.count || 0
    const growthPercent = lastWeekCount > 0 
      ? Math.round(((thisWeekCount - lastWeekCount) / lastWeekCount) * 100)
      : thisWeekCount > 0 ? 100 : 0

    // Estimate MRR (Pro = ₹49/month, Premium = ₹99/month)
    const mrr = (planCounts.pro * 49) + (planCounts.premium * 99)

    const analytics = {
      userGrowth: {
        total: totalUsers.count || 0,
        thisWeek: thisWeekCount,
        lastWeek: lastWeekCount,
        thisMonth: thisMonthUsers.count || 0,
        lastMonth: lastMonthUsers.count || 0,
        growthPercent,
      },
      planDistribution: planCounts,
      streakStats: {
        avgStreak,
        maxStreak,
        usersWithStreak,
      },
      revenue: {
        mrr,
        mrrGrowth: 0, // Would need historical data
      },
    }

    return NextResponse.json({ success: true, data: analytics })
  } catch (error) {
    console.error('Analytics error:', error)
    return NextResponse.json({ success: false, error: 'Failed to fetch analytics' }, { status: 500 })
  }
}
