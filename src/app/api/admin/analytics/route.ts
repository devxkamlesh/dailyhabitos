import { NextResponse } from 'next/server'
import { createClient } from '@/lib/db/server'
import { createServiceClient } from '@/lib/db/server'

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

    // Fetch all data in parallel
    const [
      usersResult,
      newTodayResult,
      newWeekResult,
      newMonthResult,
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

    const totalUsers = usersResult.count || 0

    // Calculate average habits per user
    const totalHabits = habitsResult.count || 0
    const avgHabitsPerUser = totalUsers > 0 ? Math.round((totalHabits / totalUsers) * 10) / 10 : 0

    const analytics = {
      users: {
        total: totalUsers,
        new_today: newTodayResult.count || 0,
        new_week: newWeekResult.count || 0,
        new_month: newMonthResult.count || 0,
      },
      habits: {
        total: totalHabits,
        active: activeHabitsResult.count || 0,
        completions_today: completionsTodayResult.count || 0,
        completions_week: completionsWeekResult.count || 0,
        completions_month: completionsMonthResult.count || 0,
        avg_per_user: avgHabitsPerUser,
      },
    }

    return NextResponse.json({ success: true, data: analytics })
  } catch (error) {
    console.error('Analytics error:', error)
    return NextResponse.json({ success: false, error: 'Failed to fetch analytics' }, { status: 500 })
  }
}
