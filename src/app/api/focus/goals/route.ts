/**
 * Focus Goals API
 * GET /api/focus/goals - Get focus goals and progress
 * PUT /api/focus/goals - Update focus goals
 */

export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { validateAuth } from '@/lib/middleware/auth'
import { rateLimit } from '@/lib/middleware/rate-limit'
import { logger, generateRequestId } from '@/lib/middleware/logging'
import { createClient } from '@/lib/supabase/server'

const updateGoalsSchema = z.object({
  daily_minutes_goal: z.number().min(0).max(480).optional(),
  daily_sessions_goal: z.number().min(0).max(20).optional(),
  weekly_minutes_goal: z.number().min(0).max(2400).optional(),
  weekly_sessions_goal: z.number().min(0).max(100).optional(),
})

export async function GET(req: NextRequest) {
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

    const supabase = await createClient()

    // Get goals from user_setting (V2 schema)
    const { data: settings } = await supabase
      .from('user_setting')
      .select('focus_goals')
      .eq('user_id', authResult.context.userId)
      .single()

    const goals = settings?.focus_goals || {
      daily_minutes_goal: 120,
      daily_sessions_goal: 4,
      weekly_minutes_goal: 600,
      weekly_sessions_goal: 20,
    }

    // Get today's progress
    const today = new Date()
    today.setHours(0, 0, 0, 0)

    // V2: focus_session table
    const { data: todaySessions } = await supabase
      .from('focus_session')
      .select('duration_minutes, xp_earned')
      .eq('user_id', authResult.context.userId)
      .eq('type', 'focus')
      .gte('started_at', today.toISOString())
      .not('ended_at', 'is', null)

    // Get this week's progress
    const weekStart = new Date()
    weekStart.setDate(weekStart.getDate() - weekStart.getDay())
    weekStart.setHours(0, 0, 0, 0)

    // V2: focus_session table
    const { data: weekSessions } = await supabase
      .from('focus_session')
      .select('duration_minutes')
      .eq('user_id', authResult.context.userId)
      .eq('type', 'focus')
      .gte('started_at', weekStart.toISOString())
      .not('ended_at', 'is', null)

    const dailyMinutes = todaySessions?.reduce((sum, s) => sum + s.duration_minutes, 0) || 0
    const dailySessions = todaySessions?.length || 0
    const weeklyMinutes = weekSessions?.reduce((sum, s) => sum + s.duration_minutes, 0) || 0
    const weeklySessions = weekSessions?.length || 0

    return NextResponse.json({
      success: true,
      data: {
        goals,
        progress: {
          daily: {
            minutes: dailyMinutes,
            sessions: dailySessions,
            minutesGoal: goals.daily_minutes_goal,
            sessionsGoal: goals.daily_sessions_goal,
            minutesPercent: goals.daily_minutes_goal > 0 ? Math.min(100, Math.round((dailyMinutes / goals.daily_minutes_goal) * 100)) : 0,
            sessionsPercent: goals.daily_sessions_goal > 0 ? Math.min(100, Math.round((dailySessions / goals.daily_sessions_goal) * 100)) : 0,
          },
          weekly: {
            minutes: weeklyMinutes,
            sessions: weeklySessions,
            minutesGoal: goals.weekly_minutes_goal,
            sessionsGoal: goals.weekly_sessions_goal,
            minutesPercent: goals.weekly_minutes_goal > 0 ? Math.min(100, Math.round((weeklyMinutes / goals.weekly_minutes_goal) * 100)) : 0,
            sessionsPercent: goals.weekly_sessions_goal > 0 ? Math.min(100, Math.round((weeklySessions / goals.weekly_sessions_goal) * 100)) : 0,
          },
        },
      },
    })
  } catch (error) {
    logger.error(`[${requestId}] Focus goals GET error`, error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function PUT(req: NextRequest) {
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

    // Validate body
    const body = await req.json()
    const validation = updateGoalsSchema.safeParse(body)
    if (!validation.success) {
      return NextResponse.json({ error: 'Invalid request body', details: validation.error.errors }, { status: 400 })
    }

    const supabase = await createClient()

    // Get current goals (V2 schema)
    const { data: settings } = await supabase
      .from('user_setting')
      .select('focus_goals')
      .eq('user_id', authResult.context.userId)
      .single()

    const currentGoals = settings?.focus_goals || {
      daily_minutes_goal: 120,
      daily_sessions_goal: 4,
      weekly_minutes_goal: 600,
      weekly_sessions_goal: 20,
    }

    const newGoals = { ...currentGoals, ...validation.data }

    // Update goals (V2 schema)
    const { error } = await supabase
      .from('user_setting')
      .upsert({
        user_id: authResult.context.userId,
        focus_goals: newGoals,
        updated_at: new Date().toISOString(),
      })

    if (error) {
      logger.error(`[${requestId}] Failed to update focus goals`, error)
      return NextResponse.json({ error: 'Failed to update goals' }, { status: 500 })
    }

    return NextResponse.json({
      success: true,
      data: { goals: newGoals },
      message: 'Goals updated',
    })
  } catch (error) {
    logger.error(`[${requestId}] Focus goals PUT error`, error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

