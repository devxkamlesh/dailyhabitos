import { NextRequest, NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase/server'

export const dynamic = 'force-dynamic'

// Verify cron secret to prevent unauthorized access
function verifyCronSecret(request: NextRequest): boolean {
  const authHeader = request.headers.get('authorization')
  const cronSecret = process.env.CRON_SECRET
  
  if (!cronSecret) {
    console.error('CRON_SECRET not configured - rejecting request')
    return false
  }
  if (!authHeader) return false
  
  const token = authHeader.replace('Bearer ', '')
  return token === cronSecret
}

export async function POST(request: NextRequest) {
  // Verify authorization
  if (!verifyCronSecret(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const serviceClient = createServiceClient()
    const now = new Date()
    const yesterday = new Date(now)
    yesterday.setDate(yesterday.getDate() - 1)
    const yesterdayStr = yesterday.toISOString().split('T')[0]

    // Get all active habits
    const { data: habits } = await serviceClient
      .from('user_habit')
      .select('id, user_id, current_streak, longest_streak')
      .eq('is_active', true)

    if (!habits || habits.length === 0) {
      return NextResponse.json({ success: true, message: 'No habits to process', processed: 0 })
    }

    // Get yesterday's completions
    const { data: completions } = await serviceClient
      .from('habit_completion')
      .select('habit_id')
      .gte('completed_at', `${yesterdayStr}T00:00:00`)
      .lt('completed_at', `${yesterdayStr}T23:59:59`)

    const completedHabitIds = new Set(completions?.map(c => c.habit_id) || [])

    // Reset streaks for habits that weren't completed yesterday
    let resetCount = 0
    for (const habit of habits) {
      if (!completedHabitIds.has(habit.id) && habit.current_streak > 0) {
        await serviceClient
          .from('user_habit')
          .update({ 
            current_streak: 0,
            longest_streak: Math.max(habit.longest_streak || 0, habit.current_streak)
          })
          .eq('id', habit.id)
        resetCount++
      }
    }

    // Log the cron execution
    await serviceClient
      .from('cron_job_log')
      .insert({
        job_id: null, // Will be linked if job exists
        status: 'success',
        duration: Date.now() - now.getTime(),
        output: JSON.stringify({ processed: habits.length, reset: resetCount }),
      })

    return NextResponse.json({ 
      success: true, 
      message: `Processed ${habits.length} habits, reset ${resetCount} streaks`,
      processed: habits.length,
      reset: resetCount,
    })
  } catch (error) {
    console.error('Reset streaks cron error:', error)
    return NextResponse.json({ 
      success: false, 
      error: error instanceof Error ? error.message : 'Unknown error' 
    }, { status: 500 })
  }
}
