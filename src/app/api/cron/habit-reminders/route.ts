/**
 * Habit Reminders Cron Job
 * POST /api/cron/habit-reminders
 * Runs every 5 minutes, checks habits with reminder_time matching current time
 */

export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase/server'

function verifyCronSecret(request: NextRequest): boolean {
  const authHeader = request.headers.get('authorization')
  const cronSecret = process.env.CRON_SECRET
  if (!cronSecret) { console.error('CRON_SECRET not configured'); return false }
  if (!authHeader) return false
  return authHeader.replace('Bearer ', '') === cronSecret
}

function addMinutes(time: string, minutes: number): string {
  const [h, m] = time.split(':').map(Number)
  const totalMinutes = h * 60 + m + minutes
  const newH = Math.floor(totalMinutes / 60) % 24
  const newM = totalMinutes % 60
  return `${String(newH).padStart(2, '0')}:${String(newM).padStart(2, '0')}`
}

export async function POST(request: NextRequest) {
  if (!verifyCronSecret(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const supabase = createServiceClient()
    const now = new Date()
    
    // Get current time in IST (UTC+5:30)
    const istOffset = 5.5 * 60 * 60 * 1000
    const istNow = new Date(now.getTime() + istOffset)
    const currentTime = istNow.toISOString().slice(11, 16) // HH:MM
    const today = istNow.toISOString().split('T')[0]

    // Get habits with reminder_time in ±2 min window
    const minTime = addMinutes(currentTime, -2)
    const maxTime = addMinutes(currentTime, 2)

    const { data: habits, error: habitsError } = await supabase
      .from('habit')
      .select(`
        id, name, user_id, reminder_time, icon,
        habit_streak(current_streak)
      `)
      .eq('is_active', true)
      .eq('is_deleted', false)
      .not('reminder_time', 'is', null)
      .gte('reminder_time', minTime)
      .lte('reminder_time', maxTime)

    if (habitsError) {
      console.error('Habits query error:', habitsError)
      return NextResponse.json({ error: 'Database error' }, { status: 500 })
    }

    if (!habits?.length) {
      return NextResponse.json({ sent: 0, time: currentTime })
    }

    // Get today's completions
    const { data: completions } = await supabase
      .from('habit_completion')
      .select('habit_id')
      .in('habit_id', habits.map(h => h.id))
      .eq('completion_date', today)

    const completedIds = new Set(completions?.map(c => c.habit_id) || [])
    const pendingHabits = habits.filter(h => !completedIds.has(h.id))

    if (!pendingHabits.length) {
      return NextResponse.json({ sent: 0, time: currentTime, allCompleted: true })
    }

    // Check user notification settings
    const userIds = [...new Set(pendingHabits.map(h => h.user_id))]
    const { data: settings } = await supabase
      .from('user_notification_setting')
      .select('user_id, push_enabled, habit_reminders, quiet_hours_enabled, quiet_hours_start, quiet_hours_end')
      .in('user_id', userIds)

    const settingsMap = new Map(settings?.map(s => [s.user_id, s]) || [])

    // Queue notifications
    let queued = 0
    for (const habit of pendingHabits) {
      const userSettings = settingsMap.get(habit.user_id)
      
      // Skip if push disabled or habit reminders disabled
      if (userSettings?.push_enabled === false) continue
      if (userSettings?.habit_reminders === false) continue
      
      // Check quiet hours
      if (userSettings?.quiet_hours_enabled) {
        const start = userSettings.quiet_hours_start || '22:00'
        const end = userSettings.quiet_hours_end || '08:00'
        if (start > end) {
          if (currentTime >= start || currentTime < end) continue
        } else {
          if (currentTime >= start && currentTime < end) continue
        }
      }

      const streak = habit.habit_streak?.[0]?.current_streak || 0
      
      await supabase.from('notification_queue').insert({
        user_id: habit.user_id,
        template_key: 'habit_reminder',
        title: `Time for ${habit.name}`,
        body: streak > 0 
          ? `Don't break your ${streak}-day streak!` 
          : 'Start building your streak today!',
        icon: habit.icon || '/icon-192.png',
        action_url: '/habits',
        channel: 'push',
        data: { habit_id: habit.id, habit_name: habit.name, streak },
      })
      queued++
    }

    return NextResponse.json({ 
      sent: queued, 
      time: currentTime,
      checked: habits.length,
      pending: pendingHabits.length,
    })
  } catch (error) {
    console.error('Habit reminders cron error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
