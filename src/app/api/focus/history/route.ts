/**
 * Focus History API
 * GET /api/focus/history - Get focus session history with filters
 */

export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from 'next/server'
import { validateAuth } from '@/lib/middleware/auth'
import { rateLimit } from '@/lib/middleware/rate-limit'
import { logger, generateRequestId } from '@/lib/middleware/logging'
import { createClient } from '@/lib/supabase/server'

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

    const { searchParams } = new URL(req.url)
    const days = parseInt(searchParams.get('days') || '7', 10)
    const limit = Math.min(parseInt(searchParams.get('limit') || '50', 10), 100)

    const supabase = await createClient()
    const startDate = new Date()
    startDate.setDate(startDate.getDate() - days)
    startDate.setHours(0, 0, 0, 0)

    // Get sessions (V2 schema)
    const { data: sessions, error } = await supabase
      .from('focus_session')
      .select('*')
      .eq('user_id', authResult.context.userId)
      .gte('started_at', startDate.toISOString())
      .not('ended_at', 'is', null)
      .order('ended_at', { ascending: false })
      .limit(limit)

    if (error) {
      logger.error(`[${requestId}] Failed to fetch focus history`, error)
      return NextResponse.json({ error: 'Failed to fetch history' }, { status: 500 })
    }

    // Group by date for daily summary
    const dailySummary: Record<string, { sessions: number; minutes: number; xp: number }> = {}

    sessions?.forEach((session) => {
      const date = session.ended_at?.split('T')[0]
      if (date) {
        if (!dailySummary[date]) {
          dailySummary[date] = { sessions: 0, minutes: 0, xp: 0 }
        }
        if (session.type === 'focus') {
          dailySummary[date].sessions++
          dailySummary[date].minutes += session.duration_minutes
          dailySummary[date].xp += session.xp_earned || 0
        }
      }
    })

    // Calculate totals
    const totalSessions = sessions?.filter(s => s.type === 'focus').length || 0
    const totalMinutes = sessions?.filter(s => s.type === 'focus').reduce((sum, s) => sum + s.duration_minutes, 0) || 0
    const totalXp = sessions?.filter(s => s.type === 'focus').reduce((sum, s) => sum + (s.xp_earned || 0), 0) || 0

    return NextResponse.json({
      success: true,
      data: {
        sessions,
        dailySummary,
        totals: {
          sessions: totalSessions,
          minutes: totalMinutes,
          xp: totalXp,
          days,
        },
      },
    })
  } catch (error) {
    logger.error(`[${requestId}] Focus history API error`, error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

