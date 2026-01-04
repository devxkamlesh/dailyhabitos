/**
 * Weekly Summary Email Cron Job
 * POST /api/cron/weekly-summary
 * Runs Monday 9am IST, sends weekly summary emails
 */

export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase/server'
import { sendEmailNotification } from '@/lib/notifications/service'
import { generateWeeklySummaryEmail } from '@/lib/notifications/email-templates'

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
    
    // Get date range for last week
    const now = new Date()
    const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)
    const startDate = weekAgo.toISOString().split('T')[0]
    const endDate = now.toISOString().split('T')[0]

    // Get users with email notifications enabled
    const { data: users, error: usersError } = await supabase
      .from('user_notification_setting')
      .select(`
        user_id,
        user:user_id(id, email, display_name)
      `)
      .eq('email_enabled', true)
      .eq('weekly_summary', true)

    if (usersError) {
      console.error('Users query error:', usersError)
      return NextResponse.json({ error: 'Database error' }, { status: 500 })
    }

    if (!users?.length) {
      return NextResponse.json({ sent: 0 })
    }

    let sent = 0
    for (const setting of users) {
      const userData = setting.user as unknown
      const user = Array.isArray(userData) ? userData[0] : userData
      if (!user || typeof user !== 'object' || !('email' in user)) continue
      const { id, email, display_name } = user as { id: string; email: string; display_name: string }
      if (!email) continue

      // Get user's weekly stats
      const { data: completions } = await supabase
        .from('habit_completion')
        .select('id, xp_earned')
        .eq('user_id', id)
        .gte('completion_date', startDate)
        .lte('completion_date', endDate)

      const totalCompletions = completions?.length || 0
      const totalXp = completions?.reduce((sum, c) => sum + (c.xp_earned || 0), 0) || 0

      // Get current streak
      const { data: streaks } = await supabase
        .from('habit_streak')
        .select('current_streak')
        .eq('user_id', id)
        .order('current_streak', { ascending: false })
        .limit(1)

      const longestStreak = streaks?.[0]?.current_streak || 0

      // Calculate perfect days (all habits completed)
      const { data: habits } = await supabase
        .from('habit')
        .select('id')
        .eq('user_id', id)
        .eq('is_active', true)
        .eq('is_deleted', false)

      const habitCount = habits?.length || 0
      
      // Skip if no habits
      if (habitCount === 0) continue

      // Send email
      const html = generateWeeklySummaryEmail({
        name: display_name || 'there',
        completions: totalCompletions,
        xp: totalXp,
        streak: longestStreak,
        habitCount,
      })

      const result = await sendEmailNotification(
        email,
        '📊 Your Week in Review',
        html
      )

      if (result.success) sent++
    }

    return NextResponse.json({ sent })
  } catch (error) {
    console.error('Weekly summary cron error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
