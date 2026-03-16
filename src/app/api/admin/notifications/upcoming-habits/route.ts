/**
 * Admin API - Upcoming Habit Reminders
 * GET /api/admin/notifications/upcoming-habits
 * Shows all habits with reminders scheduled in the next 24 hours
 */

export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase/server'
import { validateAuth } from '@/lib/middleware/auth'

async function isAdmin(userId: string): Promise<boolean> {
  const supabase = createServiceClient()
  const { data } = await supabase
    .from('user_admin_role')
    .select('role_key')
    .eq('user_id', userId)
    .single()
  return data?.role_key === 'super_admin' || data?.role_key === 'admin'
}

interface UpcomingHabit {
  id: string
  name: string
  icon: string | null
  reminder_time: string
  user_id: string
  user_email: string
  user_name: string
  current_streak: number
  is_completed_today: boolean
  has_push_enabled: boolean
}

export async function GET(req: NextRequest) {
  try {
    const authResult = await validateAuth(req)
    if (!authResult.success || !authResult.context) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    if (!(await isAdmin(authResult.context.userId))) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const supabase = createServiceClient()
    
    // Get current time in IST
    const now = new Date()
    const istOffset = 5.5 * 60 * 60 * 1000
    const istNow = new Date(now.getTime() + istOffset)
    const currentTime = istNow.toISOString().slice(11, 16)
    const today = istNow.toISOString().split('T')[0]

    // Get all habits with reminder_time set
    const { data: habits, error } = await supabase
      .from('habit')
      .select(`
        id, name, icon, reminder_time, user_id,
        user:user_id(email),
        habit_streak(current_streak)
      `)
      .eq('is_active', true)
      .eq('is_deleted', false)
      .not('reminder_time', 'is', null)
      .order('reminder_time', { ascending: true })

    if (error) {
      console.error('Habits query error:', error)
      return NextResponse.json({ error: 'Database error' }, { status: 500 })
    }

    if (!habits?.length) {
      return NextResponse.json({ 
        upcoming: [], 
        stats: { total: 0, upcoming: 0, completed: 0, pushEnabled: 0 },
        currentTime 
      })
    }

    // Get user profiles for display names
    const userIds = [...new Set(habits.map(h => h.user_id))]
    const { data: profiles } = await supabase
      .from('user_profile')
      .select('user_id, display_name')
      .in('user_id', userIds)
    
    const profileMap = new Map(profiles?.map(p => [p.user_id, p.display_name]) || [])

    // Get today's completions
    const { data: completions } = await supabase
      .from('habit_completion')
      .select('habit_id')
      .in('habit_id', habits.map(h => h.id))
      .eq('completion_date', today)

    const completedIds = new Set(completions?.map(c => c.habit_id) || [])

    // Get user notification settings
    const { data: settings } = await supabase
      .from('user_notification_setting')
      .select('user_id, push_enabled, habit_reminders')
      .in('user_id', userIds)

    const settingsMap = new Map(settings?.map(s => [s.user_id, s]) || [])

    // Get push subscriptions
    const { data: subscriptions } = await supabase
      .from('push_subscription')
      .select('user_id')
      .in('user_id', userIds)
      .eq('is_active', true)

    const hasSubscription = new Set(subscriptions?.map(s => s.user_id) || [])

    // Process habits
    const upcomingHabits: UpcomingHabit[] = habits.map(habit => {
      const userData = habit.user as { email?: string } | null
      const userSettings = settingsMap.get(habit.user_id)
      const pushEnabled = userSettings?.push_enabled !== false && 
                          userSettings?.habit_reminders !== false &&
                          hasSubscription.has(habit.user_id)

      return {
        id: habit.id,
        name: habit.name,
        icon: habit.icon,
        reminder_time: habit.reminder_time,
        user_id: habit.user_id,
        user_email: userData?.email || 'Unknown',
        user_name: profileMap.get(habit.user_id) || 'User',
        current_streak: habit.habit_streak?.[0]?.current_streak || 0,
        is_completed_today: completedIds.has(habit.id),
        has_push_enabled: pushEnabled,
      }
    })

    // Sort by reminder time, putting upcoming ones first
    const sortedHabits = upcomingHabits.sort((a, b) => {
      // Upcoming (not completed, time >= current) first
      const aUpcoming = !a.is_completed_today && a.reminder_time >= currentTime
      const bUpcoming = !b.is_completed_today && b.reminder_time >= currentTime
      
      if (aUpcoming && !bUpcoming) return -1
      if (!aUpcoming && bUpcoming) return 1
      
      return a.reminder_time.localeCompare(b.reminder_time)
    })

    // Calculate stats
    const stats = {
      total: habits.length,
      upcoming: upcomingHabits.filter(h => !h.is_completed_today && h.reminder_time >= currentTime).length,
      completed: upcomingHabits.filter(h => h.is_completed_today).length,
      pushEnabled: upcomingHabits.filter(h => h.has_push_enabled).length,
    }

    return NextResponse.json({
      upcoming: sortedHabits,
      stats,
      currentTime,
    })
  } catch (error) {
    console.error('Upcoming habits error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
