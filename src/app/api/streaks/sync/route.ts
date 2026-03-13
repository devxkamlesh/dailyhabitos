/**
 * Streak Sync API Route (V3 Schema)
 * POST /api/streaks/sync - Recalculate streak data from completions
 * 
 * IMPROVEMENT: Uses sync_streak_from_completions() database function
 * for proper streak calculation from habit_completion records
 */

export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from 'next/server'
import { validateAuth } from '@/lib/middleware/auth'
import { createClient } from '@supabase/supabase-js'
import { env } from '@/lib/config/env'

function getServiceClient() {
  return createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_KEY || env.SUPABASE_ANON_KEY, {
    auth: { autoRefreshToken: false, persistSession: false },
  })
}

export async function POST(request: NextRequest) {
  try {
    const authResult = await validateAuth(request)
    if (!authResult.success) {
      return NextResponse.json(
        { success: false, error: authResult.error },
        { status: authResult.status || 401 }
      )
    }

    const { userId } = authResult.context!
    const supabase = getServiceClient()

    // Parse optional habit_id from request body
    let habitId: string | null = null
    try {
      const body = await request.json()
      habitId = body.habit_id || null
    } catch {
      // No body or invalid JSON, sync all habits
    }

    // Use database function to sync streak from completions
    const { data: syncResults, error } = await supabase.rpc('sync_streak_from_completions', {
      p_user_id: userId,
      p_habit_id: habitId,
    })

    if (error) {
      console.error('Sync RPC error:', error)
      throw error
    }

    // Calculate summary stats
    const habits = syncResults || []
    const maxCurrentStreak = habits.length > 0 
      ? Math.max(...habits.map((h: any) => h.calculated_streak || 0))
      : 0
    
    const syncedCount = habits.filter((h: any) => h.synced).length
    const totalHabits = habits.length

    return NextResponse.json({
      success: true,
      data: {
        current_streak: maxCurrentStreak,
        synced_habits: syncedCount,
        total_habits: totalHabits,
        details: habits,
      },
    })
  } catch (error) {
    console.error('Streak sync error:', error)
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 })
  }
}
