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

    // Get habits with today's completions
    const { data: habits, error } = await supabase
      .from('habit')
      .select(`
        id, name, icon, category, type, target_value,
        habit_completion!left (id, value)
      `)
      .eq('user_id', user.id)
      .eq('is_active', true)
      .eq('is_deleted', false)
      .eq('habit_completion.completion_date', today)
      .order('sort_order', { ascending: true })

    if (error) {
      console.error('Error fetching habits:', error)
      return NextResponse.json({ error: 'Failed to fetch habits' }, { status: 500 })
    }

    // Format habits for extension
    const formattedHabits = (habits || []).map((habit: any) => {
      const completion = habit.habit_completion?.[0]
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
