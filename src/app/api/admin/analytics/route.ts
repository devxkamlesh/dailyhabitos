import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createServiceClient } from '@/lib/supabase/server'
import { PLAN_PRICING } from '@/lib/services/plan-service'

export const dynamic = 'force-dynamic'

export async function GET() {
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

    const now = new Date()
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).toISOString()
    const weekStart = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000).toISOString()
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).toISOString()
    const lastMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1).toISOString()
    const lastMonthEnd = new Date(now.getFullYear(), now.getMonth(), 0).toISOString()

    // Fetch all data in parallel
    const [
      usersResult,
      newTodayResult,
      newWeekResult,
      newMonthResult,
      subscriptionsResult,
      habitsResult,
      activeHabitsResult,
      completionsTodayResult,
      completionsWeekResult,
      completionsMonthResult,
    ] = await Promise.all([
      // Total users
      serviceClient.from('user').select('id', { count: 'exact', head: true }),
      // New users today
      serviceClient.from('user').select('id', { count: 'exact', head: true }).gte('created_at', todayStart),
      // New users this week
      serviceClient.from('user').select('id', { count: 'exact', head: true }).gte('created_at', weekStart),
      // New users this month
      serviceClient.from('user').select('id', { count: 'exact', head: true }).gte('created_at', monthStart),
      // Subscriptions by plan
      serviceClient.from('user_subscription').select('plan_key, status'),
      // Total habits
      serviceClient.from('habit').select('id', { count: 'exact', head: true }).is('deleted_at', null),
      // Active habits
      serviceClient.from('habit').select('id', { count: 'exact', head: true }).eq('is_active', true).is('deleted_at', null),
      // Completions today
      serviceClient.from('habit_completion').select('id', { count: 'exact', head: true }).gte('completed_at', todayStart),
      // Completions this week
      serviceClient.from('habit_completion').select('id', { count: 'exact', head: true }).gte('completed_at', weekStart),
      // Completions this month
      serviceClient.from('habit_completion').select('id', { count: 'exact', head: true }).gte('completed_at', monthStart),
    ])

    // Calculate plan distribution
    const planCounts: Record<string, number> = { free: 0, pro: 0, premium: 0 }
    const activeSubscriptions = (subscriptionsResult.data || []).filter(s => s.status === 'active')
    activeSubscriptions.forEach(sub => {
      if (sub.plan_key && planCounts[sub.plan_key] !== undefined) {
        planCounts[sub.plan_key]++
      }
    })
    
    // Free users = total - pro - premium
    const totalUsers = usersResult.count || 0
    planCounts.free = Math.max(0, totalUsers - planCounts.pro - planCounts.premium)

    // Calculate average habits per user
    const totalHabits = habitsResult.count || 0
    const avgHabitsPerUser = totalUsers > 0 ? Math.round((totalHabits / totalUsers) * 10) / 10 : 0

    // Revenue calculation using PLAN_PRICING constant
    const thisMonthRevenue = (planCounts.pro * PLAN_PRICING.pro.monthly) + (planCounts.premium * PLAN_PRICING.premium.monthly)
    const lastMonthRevenue = thisMonthRevenue * 0.9 // Estimate

    const analytics = {
      users: {
        total: totalUsers,
        new_today: newTodayResult.count || 0,
        new_week: newWeekResult.count || 0,
        new_month: newMonthResult.count || 0,
        by_plan: planCounts,
      },
      habits: {
        total: totalHabits,
        active: activeHabitsResult.count || 0,
        completions_today: completionsTodayResult.count || 0,
        completions_week: completionsWeekResult.count || 0,
        completions_month: completionsMonthResult.count || 0,
        avg_per_user: avgHabitsPerUser,
      },
      revenue: {
        total: thisMonthRevenue * 12, // Annualized estimate
        this_month: thisMonthRevenue,
        last_month: Math.round(lastMonthRevenue),
        by_plan: {
          pro: planCounts.pro * PLAN_PRICING.pro.monthly,
          premium: planCounts.premium * PLAN_PRICING.premium.monthly,
        },
      },
    }

    return NextResponse.json({ success: true, data: analytics })
  } catch (error) {
    console.error('Analytics error:', error)
    return NextResponse.json({ success: false, error: 'Failed to fetch analytics' }, { status: 500 })
  }
}
