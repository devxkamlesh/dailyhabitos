/**
 * Focus Session Heartbeat API
 * POST /api/focus/[id]/heartbeat - Keep session alive and validate it's still active
 * 
 * Purpose:
 * - Validates session is still active on server
 * - Detects if session was abandoned/cancelled elsewhere
 * - Provides server time for client sync
 * - Prevents stale sessions from being completed
 * 
 * Should be called every 30-60 seconds during active focus sessions
 */

export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from 'next/server'
import { validateAuth } from '@/lib/middleware/auth'
import { createClient } from '@/lib/supabase/server'

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const authResult = await validateAuth(request)
    if (!authResult.success || !authResult.context) {
      return NextResponse.json(
        { success: false, error: authResult.error },
        { status: authResult.status || 401 }
      )
    }

    const { id: sessionId } = await params
    const userId = authResult.context.userId
    const supabase = await createClient()

    // Get session with ownership check
    const { data: session, error } = await supabase
      .from('focus_session')
      .select('id, started_at, duration_minutes, ended_at, status, type')
      .eq('id', sessionId)
      .eq('user_id', userId)
      .single()

    if (error || !session) {
      return NextResponse.json(
        { success: false, error: 'Session not found', code: 'SESSION_NOT_FOUND' },
        { status: 404 }
      )
    }

    // Check if session was completed or abandoned
    if (session.ended_at || session.status !== 'active') {
      return NextResponse.json({
        success: false,
        error: 'Session already completed',
        code: 'SESSION_COMPLETED',
        data: {
          completed_at: session.ended_at,
          status: session.status,
        },
      }, { status: 400 })
    }

    // Calculate elapsed time
    const startedAt = new Date(session.started_at)
    const now = new Date()
    const elapsedMs = now.getTime() - startedAt.getTime()
    const elapsedMinutes = elapsedMs / (1000 * 60)
    const remainingMinutes = Math.max(0, session.duration_minutes - elapsedMinutes)

    // Check if session has exceeded max duration (2x expected + 5 min buffer)
    // This catches sessions that should have been completed but weren't
    const maxDuration = session.duration_minutes * 2 + 5
    if (elapsedMinutes > maxDuration) {
      // Auto-abandon stale session
      await supabase
        .from('focus_session')
        .update({
          ended_at: now.toISOString(),
          status: 'abandoned',
          xp_earned: 0,
        })
        .eq('id', sessionId)

      return NextResponse.json({
        success: false,
        error: 'Session expired and was abandoned',
        code: 'SESSION_EXPIRED',
      }, { status: 400 })
    }

    return NextResponse.json({
      success: true,
      data: {
        session_id: session.id,
        type: session.type,
        started_at: session.started_at,
        duration_minutes: session.duration_minutes,
        elapsed_minutes: Math.round(elapsedMinutes * 100) / 100,
        remaining_minutes: Math.round(remainingMinutes * 100) / 100,
        server_time: now.toISOString(),
        can_complete: elapsedMinutes >= session.duration_minutes * 0.95,
      },
    })
  } catch (error) {
    console.error('Heartbeat error:', error)
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    )
  }
}
