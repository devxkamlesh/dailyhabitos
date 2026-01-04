/**
 * Extension Toggle Habit API
 * POST /api/extension/habits/[id]/toggle - Toggle habit completion
 */

import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: habitId } = await params
    const authHeader = request.headers.get('authorization')
    
    if (!authHeader?.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const token = authHeader.split(' ')[1]
    const { completed } = await request.json()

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

    // Verify habit belongs to user
    const { data: habit, error: habitError } = await supabase
      .from('habit')
      .select('id, type, target_value')
      .eq('id', habitId)
      .eq('user_id', user.id)
      .single()

    if (habitError || !habit) {
      return NextResponse.json({ error: 'Habit not found' }, { status: 404 })
    }

    if (completed) {
      // Create completion
      const value = habit.type === 'numeric' ? (habit.target_value || 1) : 1
      
      const { error: insertError } = await supabase
        .from('habit_completion')
        .upsert({
          habit_id: habitId,
          user_id: user.id,
          completion_date: today,
          value,
          xp_earned: 10,
        }, {
          onConflict: 'habit_id,completion_date'
        })

      if (insertError) {
        console.error('Error creating completion:', insertError)
        return NextResponse.json({ error: 'Failed to complete habit' }, { status: 500 })
      }
    } else {
      // Delete completion
      const { error: deleteError } = await supabase
        .from('habit_completion')
        .delete()
        .eq('habit_id', habitId)
        .eq('user_id', user.id)
        .eq('completion_date', today)

      if (deleteError) {
        console.error('Error deleting completion:', deleteError)
        return NextResponse.json({ error: 'Failed to uncomplete habit' }, { status: 500 })
      }
    }

    return NextResponse.json({ success: true, completed })
  } catch (error) {
    console.error('Extension toggle error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
