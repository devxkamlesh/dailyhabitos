/**
 * Monthly Habits API
 * GET /api/habits/monthly - Get all habits with completions for a month
 * POST /api/habits/monthly - Toggle completion for a specific date
 * 
 * Query params:
 * - month: YYYY-MM (default: current month)
 */

export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from 'next/server'
import { createServerClient } from '@supabase/ssr'
import { validateAuth } from '@/lib/middleware/auth'
import { rateLimit, getRateLimitHeaders } from '@/lib/middleware/rate-limit'

function createSupabaseClient(request: NextRequest) {
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() { return request.cookies.getAll() },
        setAll() {},
      },
    }
  )
}

export async function GET(request: NextRequest) {
  try {
    console.log('[Monthly API] Starting GET request')
    
    const rateLimitResult = await rateLimit(request, 'api')
    if (!rateLimitResult.allowed) {
      console.log('[Monthly API] Rate limited')
      return NextResponse.json(
        { success: false, error: 'Too many requests' },
        { status: 429, headers: getRateLimitHeaders(rateLimitResult) }
      )
    }

    console.log('[Monthly API] Validating auth')
    const authResult = await validateAuth(request)
    if (!authResult.success) {
      console.log('[Monthly API] Auth failed:', authResult.error)
      return NextResponse.json(
        { success: false, error: authResult.error },
        { status: authResult.status || 401 }
      )
    }

    const { userId } = authResult.context!
    console.log('[Monthly API] Auth success, userId:', userId)
    
    const supabase = createSupabaseClient(request)

    // Parse month param
    const { searchParams } = new URL(request.url)
    const monthParam = searchParams.get('month')
    
    const now = new Date()
    let year: number, month: number
    
    if (monthParam) {
      const [y, m] = monthParam.split('-').map(Number)
      year = y
      month = m
    } else {
      year = now.getFullYear()
      month = now.getMonth() + 1
    }

    // Calculate date range for the month
    const startDate = `${year}-${String(month).padStart(2, '0')}-01`
    const lastDay = new Date(year, month, 0).getDate()
    const endDate = `${year}-${String(month).padStart(2, '0')}-${lastDay}`

    // Get all active habits
    console.log('[Monthly API] Fetching habits for user:', userId)
    const { data: habits, error: habitsError } = await supabase
      .from('habit')
      .select('id, name, icon, color, category, type, target_value, target_unit, xp_reward, requires_focus')
      .eq('user_id', userId)
      .eq('is_active', true)
      .eq('is_deleted', false)
      .order('sort_order', { ascending: true })

    if (habitsError) {
      console.error('[Monthly API] Habits fetch error:', habitsError)
      return NextResponse.json(
        { success: false, error: 'Failed to fetch habits' },
        { status: 500 }
      )
    }
    console.log('[Monthly API] Found habits:', habits?.length || 0)

    // Get all completions for the month
    console.log('[Monthly API] Fetching completions from', startDate, 'to', endDate)
    const { data: completions, error: completionsError } = await supabase
      .from('habit_completion')
      .select('habit_id, completion_date, value')
      .eq('user_id', userId)
      .gte('completion_date', startDate)
      .lte('completion_date', endDate)

    if (completionsError) {
      console.error('[Monthly API] Completions fetch error:', completionsError)
      return NextResponse.json(
        { success: false, error: 'Failed to fetch completions' },
        { status: 500 }
      )
    }
    console.log('[Monthly API] Found completions:', completions?.length || 0)

    // Build completion map: { habitId: { 'YYYY-MM-DD': value } }
    const completionMap: Record<string, Record<string, number>> = {}
    for (const c of completions || []) {
      if (!completionMap[c.habit_id]) {
        completionMap[c.habit_id] = {}
      }
      completionMap[c.habit_id][c.completion_date] = c.value || 1
    }

    // Calculate stats per habit
    const habitsWithStats = (habits || []).map(habit => {
      const habitCompletions = completionMap[habit.id] || {}
      const completedDays = Object.keys(habitCompletions).length
      const totalDays = now.getMonth() + 1 === month && now.getFullYear() === year 
        ? now.getDate() 
        : lastDay
      const completionRate = totalDays > 0 ? Math.round((completedDays / totalDays) * 100) : 0

      return {
        ...habit,
        completions: habitCompletions,
        completedDays,
        totalDays,
        completionRate,
      }
    })

    // Calculate overall stats
    const totalHabits = habitsWithStats.length
    const totalPossibleCompletions = habitsWithStats.reduce((sum, h) => sum + h.totalDays, 0)
    const totalActualCompletions = habitsWithStats.reduce((sum, h) => sum + h.completedDays, 0)
    const overallRate = totalPossibleCompletions > 0 
      ? Math.round((totalActualCompletions / totalPossibleCompletions) * 100) 
      : 0

    // Daily completion rates for the chart
    const dailyRates: { date: string; rate: number; completed: number; total: number }[] = []
    for (let day = 1; day <= lastDay; day++) {
      const dateStr = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
      const dayDate = new Date(year, month - 1, day)
      
      // Skip future days
      if (dayDate > now) break
      
      let completed = 0
      for (const habit of habitsWithStats) {
        if (habit.completions[dateStr]) completed++
      }
      
      dailyRates.push({
        date: dateStr,
        rate: totalHabits > 0 ? Math.round((completed / totalHabits) * 100) : 0,
        completed,
        total: totalHabits,
      })
    }

    return NextResponse.json({
      success: true,
      data: {
        month: { year, month, startDate, endDate, totalDays: lastDay },
        habits: habitsWithStats,
        stats: {
          totalHabits,
          totalCompletions: totalActualCompletions,
          overallRate,
          goalRate: 80, // Default goal
        },
        dailyRates,
      }
    }, { headers: getRateLimitHeaders(rateLimitResult) })
  } catch (error) {
    console.error('[Monthly API] Unhandled error:', error)
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    )
  }
}


/**
 * POST /api/habits/monthly - Toggle completion for a specific date
 * Body: { habitId: string, date: string (YYYY-MM-DD), value?: number }
 */
export async function POST(request: NextRequest) {
  try {
    const rateLimitResult = await rateLimit(request, 'api')
    if (!rateLimitResult.allowed) {
      return NextResponse.json(
        { success: false, error: 'Too many requests' },
        { status: 429, headers: getRateLimitHeaders(rateLimitResult) }
      )
    }

    const authResult = await validateAuth(request)
    if (!authResult.success) {
      return NextResponse.json(
        { success: false, error: authResult.error },
        { status: authResult.status || 401 }
      )
    }

    const { userId } = authResult.context!
    const supabase = createSupabaseClient(request)

    const body = await request.json()
    const { habitId, date, value = 1 } = body

    if (!habitId || !date) {
      return NextResponse.json(
        { success: false, error: 'habitId and date are required' },
        { status: 400 }
      )
    }

    // Validate date format
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      return NextResponse.json(
        { success: false, error: 'Invalid date format. Use YYYY-MM-DD' },
        { status: 400 }
      )
    }

    // Don't allow future dates
    const targetDate = new Date(date)
    const today = new Date()
    today.setHours(23, 59, 59, 999)
    if (targetDate > today) {
      return NextResponse.json(
        { success: false, error: 'Cannot complete habits for future dates' },
        { status: 400 }
      )
    }

    // Verify habit belongs to user
    const { data: habit, error: habitError } = await supabase
      .from('habit')
      .select('id, name, xp_reward, requires_focus')
      .eq('id', habitId)
      .eq('user_id', userId)
      .single()

    if (habitError || !habit) {
      return NextResponse.json(
        { success: false, error: 'Habit not found' },
        { status: 404 }
      )
    }

    // Check if completion exists for this date
    const { data: existing } = await supabase
      .from('habit_completion')
      .select('id')
      .eq('habit_id', habitId)
      .eq('user_id', userId)
      .eq('completion_date', date)
      .single()

    if (existing) {
      // Delete existing completion (uncomplete)
      const { error: deleteError } = await supabase
        .from('habit_completion')
        .delete()
        .eq('id', existing.id)

      if (deleteError) {
        return NextResponse.json(
          { success: false, error: 'Failed to uncomplete habit' },
          { status: 500 }
        )
      }

      return NextResponse.json({
        success: true,
        data: { completed: false, date, habitId }
      }, { headers: getRateLimitHeaders(rateLimitResult) })
    } else {
      // Create new completion
      const { error: insertError } = await supabase
        .from('habit_completion')
        .insert({
          habit_id: habitId,
          user_id: userId,
          completion_date: date,
          value,
          xp_earned: habit.xp_reward || 10,
          source: 'manual',
        })

      if (insertError) {
        console.error('Insert error:', insertError)
        return NextResponse.json(
          { success: false, error: 'Failed to complete habit' },
          { status: 500 }
        )
      }

      return NextResponse.json({
        success: true,
        data: { completed: true, date, habitId, xp_earned: habit.xp_reward || 10 }
      }, { headers: getRateLimitHeaders(rateLimitResult) })
    }
  } catch (error) {
    console.error('Monthly habits toggle error:', error)
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    )
  }
}
