import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createClient as createSupabaseClient } from '@supabase/supabase-js'
import { env } from '@/lib/config/env'

export const dynamic = 'force-dynamic'

function getServiceClient() {
  return createSupabaseClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_KEY || env.SUPABASE_ANON_KEY, {
    auth: { autoRefreshToken: false, persistSession: false },
  })
}

interface HabitData {
  id: string
  name: string
  category: string | null
  frequency: string
  is_active: boolean
  created_at: string
  habit_streak: { current_streak: number; longest_streak: number }[] | null
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ userId: string }> }
) {
  try {
    const { userId } = await params
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })

    const serviceClient = getServiceClient()
    
    // Check admin role
    const { data: role } = await serviceClient
      .from('user_admin_role')
      .select('role_key')
      .eq('user_id', user.id)
      .single()
    
    if (!role || !['super_admin', 'admin'].includes(role.role_key)) {
      return NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 })
    }

    // Fetch habits with streak data
    const { data: habits, error: habitsError } = await serviceClient
      .from('habit')
      .select(`
        id,
        name,
        category,
        frequency,
        is_active,
        created_at,
        habit_streak (
          current_streak,
          longest_streak
        )
      `)
      .eq('user_id', userId)
      .is('deleted_at', null)
      .order('created_at', { ascending: false })

    if (habitsError) {
      console.error('Error fetching habits:', habitsError)
      return NextResponse.json({ success: false, error: habitsError.message }, { status: 500 })
    }

    // Get completion counts for each habit
    const habitIds = (habits || []).map(h => h.id)
    
    let completionCounts: Record<string, number> = {}
    if (habitIds.length > 0) {
      const { data: completions } = await serviceClient
        .from('habit_completion')
        .select('habit_id')
        .in('habit_id', habitIds)
      
      completionCounts = (completions || []).reduce((acc, c) => {
        acc[c.habit_id] = (acc[c.habit_id] || 0) + 1
        return acc
      }, {} as Record<string, number>)
    }

    // Get total days since habit creation for completion rate calculation
    const transformedHabits = (habits || []).map((habit: HabitData) => {
      const streak = Array.isArray(habit.habit_streak) ? habit.habit_streak[0] : habit.habit_streak
      const totalCompletions = completionCounts[habit.id] || 0
      
      // Calculate completion rate based on days since creation
      const createdDate = new Date(habit.created_at)
      const now = new Date()
      const daysSinceCreation = Math.max(1, Math.ceil((now.getTime() - createdDate.getTime()) / (1000 * 60 * 60 * 24)))
      
      // Adjust expected completions based on frequency
      let expectedCompletions = daysSinceCreation
      if (habit.frequency === 'weekly') {
        expectedCompletions = Math.ceil(daysSinceCreation / 7)
      } else if (habit.frequency === 'monthly') {
        expectedCompletions = Math.ceil(daysSinceCreation / 30)
      }
      
      const completionRate = expectedCompletions > 0 
        ? Math.min(100, Math.round((totalCompletions / expectedCompletions) * 100))
        : 0

      return {
        id: habit.id,
        name: habit.name,
        category: habit.category || 'uncategorized',
        frequency: habit.frequency,
        is_active: habit.is_active,
        created_at: habit.created_at,
        current_streak: streak?.current_streak || 0,
        longest_streak: streak?.longest_streak || 0,
        total_completions: totalCompletions,
        completion_rate: completionRate,
      }
    })

    return NextResponse.json({
      success: true,
      data: transformedHabits,
    })
  } catch (error) {
    console.error('Error fetching user habits:', error)
    return NextResponse.json({ success: false, error: 'Failed to fetch habits' }, { status: 500 })
  }
}
