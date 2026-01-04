/**
 * Calendar Day Details API
 * GET /api/calendar/day/[date] - Get detailed habit data for a specific date
 */

export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from 'next/server'
import { validateAuth } from '@/lib/middleware/auth'
import { rateLimit } from '@/lib/middleware/rate-limit'
import { logger, generateRequestId } from '@/lib/middleware/logging'
import { createClient } from '@/lib/supabase/server'

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ date: string }> }
) {
  const requestId = generateRequestId()
  logger.request(req, requestId)

  try {
    // Auth check
    const authResult = await validateAuth(req)
    if (!authResult.success || !authResult.context) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Rate limit
    const rateLimitResult = await rateLimit(req, 'api')
    if (!rateLimitResult.allowed) {
      return NextResponse.json({ error: 'Rate limit exceeded' }, { status: 429 })
    }

    const { date } = await params
    const supabase = await createClient()

    // Validate date format
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      return NextResponse.json({ error: 'Invalid date format. Use YYYY-MM-DD' }, { status: 400 })
    }

    // Get all habits for the user (V2 schema)
    const { data: habits, error: habitsError } = await supabase
      .from('habit')
      .select('id, name, icon, type, target_value, target_unit')
      .eq('user_id', authResult.context.userId)
      .eq('is_active', true)
      .eq('is_deleted', false)
      .order('sort_order', { ascending: true })

    if (habitsError) {
      logger.error(`[${requestId}] Failed to fetch habits`, habitsError)
      return NextResponse.json({ error: 'Failed to fetch habits' }, { status: 500 })
    }

    // Get habit completions for the date (V2 schema)
    const { data: logs, error: logsError } = await supabase
      .from('habit_completion')
      .select('habit_id, value, notes, xp_earned')
      .eq('user_id', authResult.context.userId)
      .eq('completion_date', date)

    if (logsError) {
      logger.error(`[${requestId}] Failed to fetch logs`, logsError)
      return NextResponse.json({ error: 'Failed to fetch logs' }, { status: 500 })
    }

    // Create a map of logs by habit_id
    const logsMap = new Map(logs?.map(log => [log.habit_id, log]) || [])

    // Build habit details (V2: completion exists = completed)
    const habitDetails = habits?.map(habit => {
      const log = logsMap.get(habit.id)
      return {
        id: habit.id,
        name: habit.name,
        icon: habit.icon || 'check',
        type: habit.type,
        completed: !!log,
        value: log?.value || 0,
        target: habit.target_value,
        target_unit: habit.target_unit,
        notes: log?.notes || null,
        xp_earned: log?.xp_earned || 0,
      }
    }) || []

    // Calculate stats
    const completed = habitDetails.filter(h => h.completed).length
    const total = habitDetails.length
    const completionRate = total > 0 ? Math.round((completed / total) * 100) : 0
    const isPerfectDay = total > 0 && completed === total
    const totalXp = habitDetails.reduce((sum, h) => sum + h.xp_earned, 0)

    // Check if journal entry exists (V2 schema)
    const { data: journal } = await supabase
      .from('journal_entry')
      .select('id')
      .eq('user_id', authResult.context.userId)
      .eq('entry_date', date)
      .single()

    return NextResponse.json({
      success: true,
      data: {
        date,
        completed,
        total,
        completionRate,
        isPerfectDay,
        totalXp,
        hasJournal: !!journal,
        habits: habitDetails,
      },
    })
  } catch (error) {
    logger.error(`[${requestId}] Calendar day API error`, error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
