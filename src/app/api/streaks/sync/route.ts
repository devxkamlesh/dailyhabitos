/**
 * Streak Sync API Route (V2 Schema)
 * POST /api/streaks/sync - Manually sync streak data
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

    // V2: Get streak from habit_streak table
    const { data: streaks } = await supabase
      .from('habit_streak')
      .select('current_streak, longest_streak')
      .eq('user_id', userId)

    if (!streaks || streaks.length === 0) {
      return NextResponse.json({
        success: true,
        data: {
          current_streak: 0,
          longest_streak: 0,
        },
      })
    }

    // Calculate max streaks across all habits
    const maxCurrentStreak = Math.max(...streaks.map(s => s.current_streak || 0))
    const maxLongestStreak = Math.max(...streaks.map(s => s.longest_streak || 0))
    const syncedLongest = Math.max(maxLongestStreak, maxCurrentStreak)

    return NextResponse.json({
      success: true,
      data: {
        current_streak: maxCurrentStreak,
        longest_streak: syncedLongest,
      },
    })
  } catch (error) {
    console.error('Streak sync error:', error)
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 })
  }
}
