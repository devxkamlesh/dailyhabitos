/**
 * Extension Habits API
 * GET /api/extension/habits - Get today's habits for extension
 */

import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

export async function GET(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization')
    if (!authHeader?.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const token = authHeader.split(' ')[1]
    
    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      { global: { headers: { Authorization: `Bearer ${token}` } } }
    )

    const { data: { user }, error: authError } = await supabase.auth.getUser(token)
    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Get today's date
    const now = new Date()
    const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`

    // Get ALL active habits first
    const { data: habits, error: habitsError } = await supabase
      .from('habit')
      .select('id, name, icon, category, type, target_value')
      .eq('user_id', user.id)
      .eq('is_active', true)
      .eq('is_deleted', false)
      .order('sort_order', { ascending: true })

    if (habitsError) {
      console.error('Error fetching habits:', habitsError)
      return NextResponse.json({ error: 'Failed to fetch habits' }, { status: 500 })
    }

    // Get today's completions separately
    const habitIds = (habits || []).map(h => h.id)
    const { data: completions, error: completionsError } = habitIds.length > 0
      ? await supabase
          .from('habit_completion')
          .select('habit_id, id, value')
          .eq('user_id', user.id)
          .in('habit_id', habitIds)
          .eq('completion_date', today)
      : { data: [], error: null }

    if (completionsError) {
      console.error('Error fetching completions:', completionsError)
      return NextResponse.json({ error: 'Failed to fetch completions' }, { status: 500 })
    }

    // Create a map of completions by habit_id
    const completionsMap = new Map(
      (completions || []).map((c: any) => [c.habit_id, c])
    )

    // Format habits for extension
    const formattedHabits = (habits || []).map((habit: any) => {
      const completion = completionsMap.get(habit.id)
      const isCompleted = habit.type === 'numeric'
        ? (completion?.value || 0) >= (habit.target_value || 1)
        : !!completion

      return {
        id: habit.id,
        name: habit.name,
        icon: habit.icon,
        category: habit.category,
        completed: isCompleted,
      }
    })

    return NextResponse.json({ habits: formattedHabits })
  } catch (error) {
    console.error('Extension habits error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
