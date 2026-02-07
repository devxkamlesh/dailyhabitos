import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
)

// POST /api/tasks/complete - Complete a task
export async function POST(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization')
    if (!authHeader) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { data: { user }, error: authError } = await supabase.auth.getUser(
      authHeader.replace('Bearer ', '')
    )
    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { task_id } = await request.json()

    if (!task_id) {
      return NextResponse.json({ error: 'Task ID required' }, { status: 400 })
    }

    // Use the database function for atomic completion
    const { data, error } = await supabase.rpc('complete_task', {
      p_user_id: user.id,
      p_task_id: task_id
    })

    if (error) {
      console.error('Complete task error:', error)
      return NextResponse.json({ 
        error: error.message || 'Failed to complete task' 
      }, { status: 400 })
    }

    const result = data?.[0] || data

    return NextResponse.json({ 
      success: true, 
      data: {
        task_id: result.task_id,
        xp_earned: result.xp_earned,
        early_bonus: result.early_bonus,
        total_xp: result.total_xp
      }
    })
  } catch (error) {
    console.error('Error completing task:', error)
    return NextResponse.json({ error: 'Failed to complete task' }, { status: 500 })
  }
}

// DELETE /api/tasks/complete - Uncomplete a task
export async function DELETE(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization')
    if (!authHeader) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { data: { user }, error: authError } = await supabase.auth.getUser(
      authHeader.replace('Bearer ', '')
    )
    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const task_id = searchParams.get('task_id')

    if (!task_id) {
      return NextResponse.json({ error: 'Task ID required' }, { status: 400 })
    }

    const { data, error } = await supabase.rpc('uncomplete_task', {
      p_user_id: user.id,
      p_task_id: task_id
    })

    if (error) throw error

    if (!data) {
      return NextResponse.json({ 
        error: 'Cannot uncomplete task (may be from a different day)' 
      }, { status: 400 })
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Error uncompleting task:', error)
    return NextResponse.json({ error: 'Failed to uncomplete task' }, { status: 500 })
  }
}
