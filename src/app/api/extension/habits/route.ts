/**
 * Extension Habits API
 * GET /api/extension/habits - Get today's habits for extension
 */

export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/db/server'
import { validateAuth } from '@/lib/middleware/auth'

export async function GET(request: NextRequest) {
  try {
    // validateAuth accepts the session cookie or `Authorization: Bearer <session>`,
    // so the extension works whether or not it can send cookies to this origin.
    const authResult = await validateAuth(request)
    if (!authResult.success || !authResult.context) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const user = authResult.context.user

    // Service client because there is no longer a Supabase JWT to carry RLS.
    // Every query below is explicitly scoped with .eq('user_id', user.id), which
    // is what actually keeps one user out of another's habits.
    const supabase = createServiceClient()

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
