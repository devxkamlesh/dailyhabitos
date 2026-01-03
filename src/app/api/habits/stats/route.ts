/**
 * Habits Stats API Route
 * GET /api/habits/stats - Get habit statistics including perfect days
 */

export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from 'next/server'
import { validateAuth } from '@/lib/middleware/auth'
import { createClient } from '@supabase/supabase-js'

export async function GET(request: NextRequest) {
  try {
    // Authentication
    const authResult = await validateAuth(request)
    if (!authResult.success) {
      return NextResponse.json(
        { success: false, error: authResult.error },
        { status: authResult.status || 401 }
      )
    }

    const { userId } = authResult.context!

    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      { auth: { autoRefreshToken: false, persistSession: false } }
    )

    // Get active habits count (V2 schema)
    const { data: habits } = await supabase
      .from('habit')
      .select('id')
      .eq('user_id', userId)
      .eq('is_active', true)
      .eq('is_deleted', false)

    const totalHabits = habits?.length || 0

    if (totalHabits === 0) {
      return NextResponse.json({
        success: true,
        data: { perfectDays: 0, totalHabits: 0, activeDays: 0 }
      })
    }

    // Get all habit completions grouped by date (V2 schema)
    const { data: logs } = await supabase
      .from('habit_completion')
      .select('completion_date')
      .eq('user_id', userId)

    // Count completions per date
    const dateCompletions: Record<string, number> = {}
    logs?.forEach((log) => {
      dateCompletions[log.completion_date] = (dateCompletions[log.completion_date] || 0) + 1
    })

    // Count perfect days (days where all habits were completed)
    let perfectDays = 0
    let activeDays = 0
    Object.values(dateCompletions).forEach((count) => {
      if (count > 0) activeDays++
      if (count >= totalHabits) perfectDays++
    })

    return NextResponse.json({
      success: true,
      data: { perfectDays, totalHabits, activeDays }
    })
  } catch (error) {
    console.error('Habits stats error:', error)
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 })
  }
}
