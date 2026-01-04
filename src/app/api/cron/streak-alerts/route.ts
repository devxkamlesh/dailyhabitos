/**
 * Streak at Risk Alerts Cron Job
 * POST /api/cron/streak-alerts
 * Runs daily at 10pm IST, alerts users about incomplete habits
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

export async function POST(request: NextRequest) {
  if (!verifyCronSecret(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const supabase = createServiceClient()
    
    // Get current date in IST
    const now = new Date()
    const istOffset = 5.5 * 60 * 60 * 1000
    const istNow = new Date(now.getTime() + istOffset)
    const today = istNow.toISOString().split('T')[0]

    // Get habits with active streaks that haven't been completed today
    const { data: habitsWithStreaks, error } = await supabase
      .from('habit')
      .select(`
        id, name, user_id, icon,
        habit_streak!inner(current_streak)
      `)
      .eq('is_active', true)
      .eq('is_deleted', false)
      .gt('habit_streak.current_streak', 0)

    if (error) {
      console.error('Streak alerts query error:', error)
      return NextResponse.json({ error: 'Database error' }, { status: 500 })
    }

    if (!habitsWithStreaks?.length) {
      return NextResponse.json({ sent: 0 })
    }

    // Get today's completions
    const { data: completions } = await supabase
      .from('habit_completion')
      .select('habit_id')
      .in('habit_id', habitsWithStreaks.map(h => h.id))
      .eq('completion_date', today)

    const completedIds = new Set(completions?.map(c => c.habit_id) || [])
    const atRiskHabits = habitsWithStreaks.filter(h => !completedIds.has(h.id))

    if (!atRiskHabits.length) {
      return NextResponse.json({ sent: 0, allCompleted: true })
    }

    // Check user notification settings
    const userIds = [...new Set(atRiskHabits.map(h => h.user_id))]
    const { data: settings } = await supabase
      .from('user_notification_setting')
      .select('user_id, push_enabled, streak_alerts')
      .in('user_id', userIds)

    const settingsMap = new Map(settings?.map(s => [s.user_id, s]) || [])

    // Queue notifications (one per user with all at-risk habits)
    const userHabits = new Map<string, typeof atRiskHabits>()
    for (const habit of atRiskHabits) {
      if (!userHabits.has(habit.user_id)) userHabits.set(habit.user_id, [])
      userHabits.get(habit.user_id)!.push(habit)
    }

    let queued = 0
    for (const [userId, habits] of userHabits) {
      const userSettings = settingsMap.get(userId)
      if (userSettings?.push_enabled === false) continue
      if (userSettings?.streak_alerts === false) continue

      const habitNames = habits.map(h => h.name).slice(0, 3)
      const moreCount = habits.length - 3
      const body = moreCount > 0 
        ? `${habitNames.join(', ')} +${moreCount} more not done. Complete before midnight!`
        : `${habitNames.join(', ')} not done yet. Complete before midnight!`

      await supabase.from('notification_queue').insert({
        user_id: userId,
        template_key: 'streak_at_risk',
        title: '⚠️ Streak at risk!',
        body,
        action_url: '/habits',
        channel: 'push',
        priority: 'high',
        data: { habit_count: habits.length },
      })
      queued++
    }

    return NextResponse.json({ 
      sent: queued,
      atRiskHabits: atRiskHabits.length,
      usersNotified: queued,
    })
  } catch (error) {
    console.error('Streak alerts cron error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
