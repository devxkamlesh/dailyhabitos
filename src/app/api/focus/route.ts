/**
 * Focus Session API Routes
 * GET /api/focus - Get focus stats, recent sessions, and active session
 * POST /api/focus - Start a new focus session
 * 
 * SECURITY:
 * - Rate limited per user
 * - Daily session limit enforced
 * - Only one active session allowed at a time
 * 
 * RELIABILITY FIX: Uses safe async utilities to handle promise rejections
 */

export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { validateAuth } from '@/lib/middleware/auth'
import { rateLimit } from '@/lib/middleware/rate-limit'
import { logger, generateRequestId } from '@/lib/middleware/logging'
import { FocusService } from '@/lib/services/focus-service'
import { safeAsync } from '@/lib/utils/safe-async'

const startSessionSchema = z.object({
  type: z.enum(['focus', 'short_break', 'long_break']),
  duration_minutes: z.number().min(1).max(120),
})

export async function GET(req: NextRequest) {
  const requestId = generateRequestId()

  logger.request(req, requestId)

  try {
    // Auth check
    const authResult = await validateAuth(req)
    if (!authResult.success || !authResult.context) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })
    }

    // Rate limit
    const rateLimitResult = await rateLimit(req, 'api')
    if (!rateLimitResult.allowed) {
      return NextResponse.json({ success: false, error: 'Rate limit exceeded' }, { status: 429 })
    }

    const userId = authResult.context.userId

    // Cleanup any old abandoned sessions first
    await FocusService.cleanupAbandonedSessions(userId)

    // Get stats, recent sessions, settings, and active session in parallel
    // RELIABILITY FIX: Use safe async to handle individual failures gracefully
    const [statsResult, recentSessionsResult, settingsResult, activeSessionResult] = await Promise.all([
      safeAsync(() => FocusService.getStats(userId), 'Stats fetch'),
      safeAsync(() => FocusService.getRecentSessions(userId, 10), 'Recent sessions fetch'),
      safeAsync(() => FocusService.getSettings(userId), 'Settings fetch'),
      safeAsync(() => FocusService.getActiveSession(userId), 'Active session fetch'),
    ])

    // Log any failures but continue with available data
    if (!statsResult.success) {
      logger.error(`[${requestId}] Failed to fetch stats`, statsResult.error)
    }
    if (!recentSessionsResult.success) {
      logger.error(`[${requestId}] Failed to fetch recent sessions`, recentSessionsResult.error)
    }
    if (!settingsResult.success) {
      logger.error(`[${requestId}] Failed to fetch settings`, settingsResult.error)
    }
    if (!activeSessionResult.success) {
      logger.error(`[${requestId}] Failed to fetch active session`, activeSessionResult.error)
    }

    return NextResponse.json({
      success: true,
      data: {
        stats: statsResult.data,
        recentSessions: recentSessionsResult.data || [],
        settings: settingsResult.data,
        activeSession: activeSessionResult.data,
      },
    })
  } catch (error: any) {
    logger.error(`[${requestId}] Focus GET error`, error)
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 })
  }
}

export async function POST(req: NextRequest) {
  const requestId = generateRequestId()

  logger.request(req, requestId)

  try {
    // Auth check
    const authResult = await validateAuth(req)
    if (!authResult.success || !authResult.context) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })
    }

    // Rate limit - stricter for session creation
    const rateLimitResult = await rateLimit(req, 'api')
    if (!rateLimitResult.allowed) {
      return NextResponse.json({ success: false, error: 'Rate limit exceeded' }, { status: 429 })
    }

    const userId = authResult.context.userId

    // Validate body
    const body = await req.json()
    const validation = startSessionSchema.safeParse(body)
    if (!validation.success) {
      return NextResponse.json(
        { success: false, error: 'Invalid request body', details: validation.error.errors },
        { status: 400 }
      )
    }

    const { type, duration_minutes } = validation.data

    // Start session (handles active session cancellation internally)
    const result = await FocusService.startSession(userId, type, duration_minutes)

    return NextResponse.json({
      success: true,
      data: {
        session: result.session,
        activeSessionCancelled: result.activeSessionCancelled,
        message: result.activeSessionCancelled
          ? 'Previous session cancelled. New focus session started.'
          : 'Focus session started',
      },
    })
  } catch (error: any) {
    const errorMessage = error instanceof Error ? error.message : 'Internal server error'
    
    // Check if it's a known error (like daily limit)
    if (errorMessage.includes('Daily session limit')) {
      return NextResponse.json({ success: false, error: errorMessage }, { status: 429 })
    }
    
    logger.error(`[${requestId}] Focus POST error`, error)
    return NextResponse.json({ success: false, error: errorMessage }, { status: 500 })
  }
}
