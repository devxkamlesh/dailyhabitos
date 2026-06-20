import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { z } from 'zod'

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
)

// Validation schemas
const createTaskSchema = z.object({
  title: z.string().min(1).max(200),
  description: z.string().max(1000).optional(),
  priority: z.enum(['low', 'medium', 'high']).default('medium'),
  due_date: z.string().optional(),
  due_time: z.string().optional(),
  tags: z.array(z.string()).default([]),
  parent_id: z.string().uuid().optional(),
  is_recurring: z.boolean().default(false),
  recurrence_rule: z.enum(['daily', 'weekly', 'monthly']).optional(),
  recurrence_end_date: z.string().optional(),
})

const updateTaskSchema = createTaskSchema.partial().extend({
  id: z.string().uuid(),
  sort_order: z.number().optional(),
})

// GET /api/tasks - Get user's tasks
export async function GET(request: NextRequest) {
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
    const filter = searchParams.get('filter') || 'today' // today, upcoming, completed, all
    const tag = searchParams.get('tag')

    let query = supabase
      .from('task')
      .select('*')
      .eq('user_id', user.id)
      .eq('is_deleted', false)
      .is('parent_id', null) // Only top-level tasks
      .order('sort_order', { ascending: true })
      .order('created_at', { ascending: false })

    const today = new Date().toISOString().split('T')[0]

    switch (filter) {
      case 'today':
        query = query
          .eq('is_completed', false)
          .or(`due_date.is.null,due_date.lte.${today}`)
        break
      case 'today_all':
        // Get all tasks for today (both completed and incomplete) for dashboard
        query = query.or(`due_date.is.null,due_date.eq.${today}`)
        break
      case 'upcoming':
        query = query
          .eq('is_completed', false)
          .gt('due_date', today)
        break
      case 'completed':
        query = query.eq('is_completed', true)
        break
      case 'overdue':
        query = query
          .eq('is_completed', false)
          .lt('due_date', today)
        break
      case 'date':
        // View tasks for a specific date - show both completed and incomplete
        const specificDate = searchParams.get('date')
        if (specificDate) {
          query = query.eq('due_date', specificDate)
        }
        break
      // 'all' - no additional filters, shows all tasks
    }

    if (tag) {
      query = query.contains('tags', [tag])
    }

    const { data: tasks, error } = await query

    if (error) throw error

    // Get subtasks for each task
    const taskIds = (tasks || []).map(t => t.id)
    let subtasks: any[] = []
    
    if (taskIds.length > 0) {
      const { data: subs } = await supabase
        .from('task')
        .select('*')
        .in('parent_id', taskIds)
        .eq('is_deleted', false)
        .order('sort_order', { ascending: true })
      
      subtasks = subs || []
    }

    // Attach subtasks to parent tasks
    const tasksWithSubtasks = (tasks || []).map(task => ({
      ...task,
      subtasks: subtasks.filter(s => s.parent_id === task.id)
    }))

    // Calculate stats
    const stats = {
      total: tasksWithSubtasks.length,
      completed: tasksWithSubtasks.filter(t => t.is_completed).length,
      today_xp: tasksWithSubtasks
        .filter(t => t.is_completed && t.completed_at?.startsWith(today))
        .reduce((sum, t) => sum + (t.xp_earned || 0), 0)
    }

    return NextResponse.json({ 
      success: true, 
      data: tasksWithSubtasks,
      stats 
    })
  } catch (error) {
    console.error('Error fetching tasks:', error)
    return NextResponse.json({ error: 'Failed to fetch tasks' }, { status: 500 })
  }
}

// POST /api/tasks - Create new task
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

    const body = await request.json()
    const validation = createTaskSchema.safeParse(body)
    
    if (!validation.success) {
      return NextResponse.json({ 
        error: 'Invalid input', 
        details: validation.error.errors 
      }, { status: 400 })
    }

    const taskData = {
      ...validation.data,
      user_id: user.id,
      xp_reward: validation.data.priority === 'high' ? 5 : 
                 validation.data.priority === 'low' ? 2 : 3
    }

    const { data: task, error } = await supabase
      .from('task')
      .insert(taskData)
      .select()
      .single()

    if (error) throw error

    return NextResponse.json({ success: true, data: task })
  } catch (error) {
    console.error('Error creating task:', error)
    return NextResponse.json({ error: 'Failed to create task' }, { status: 500 })
  }
}

// PATCH /api/tasks - Update task
export async function PATCH(request: NextRequest) {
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

    const body = await request.json()
    const validation = updateTaskSchema.safeParse(body)
    
    if (!validation.success) {
      return NextResponse.json({ 
        error: 'Invalid input', 
        details: validation.error.errors 
      }, { status: 400 })
    }

    const { id, ...updates } = validation.data

    // Recalculate XP if priority changed
    const updateData: Record<string, any> = { ...updates }
    if (updates.priority) {
      updateData.xp_reward = updates.priority === 'high' ? 5 : 
                             updates.priority === 'low' ? 2 : 3
    }

    const { data: task, error } = await supabase
      .from('task')
      .update(updateData)
      .eq('id', id)
      .eq('user_id', user.id)
      .select()
      .single()

    if (error) throw error

    return NextResponse.json({ success: true, data: task })
  } catch (error) {
    console.error('Error updating task:', error)
    return NextResponse.json({ error: 'Failed to update task' }, { status: 500 })
  }
}

// DELETE /api/tasks - Soft delete task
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
    const id = searchParams.get('id')

    if (!id) {
      return NextResponse.json({ error: 'Task ID required' }, { status: 400 })
    }

    const { error } = await supabase
      .from('task')
      .update({ is_deleted: true })
      .eq('id', id)
      .eq('user_id', user.id)

    if (error) throw error

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Error deleting task:', error)
    return NextResponse.json({ error: 'Failed to delete task' }, { status: 500 })
  }
}
