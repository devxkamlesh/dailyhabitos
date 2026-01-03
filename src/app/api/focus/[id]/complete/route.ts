/**
 * Focus Session Complete API Route
 * POST /api/focus/[id]/complete - Complete a focus session
 * 
 * SECURITY:
 * - Validates session ownership
 * - Validates minimum elapsed time (server-side)
 * - Idempotent - safe to call multiple times
 * - NO XP awarded here (XP comes from habit completion only)
 */

import { NextRequest, NextResponse } from 'next/server'
import { validateAuth } from '@/lib/middleware/auth'
import { rateLimit } from '@/lib/middleware/rate-limit'
import { logger, generateRequestId } from '@/lib/middleware/logging'
import { FocusService } from '@/lib/services/focus-service'

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: sessionId } = await params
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

    // Validate session ID format
    if (!sessionId || sessionId.length < 10) {
      return NextResponse.json({ success: false, error: 'Invalid session ID' }, { status: 400 })
    }

    // Complete session (validates ownership, elapsed time, and idempotency)
    const result = await FocusService.completeSession(authResult.context.userId, sessionId)

    return NextResponse.json({
      success: true,
      data: {
        session: result.session,
        alreadyCompleted: result.alreadyCompleted,
        xpEarned: 0,
        message: result.alreadyCompleted
          ? 'Session was already completed'
          : 'Focus session completed! Complete a habit to earn XP.',
      },
    })
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Internal server error'
    
    // Handle specific error cases
    if (errorMessage.includes('Session not found') || errorMessage.includes('access denied')) {
      return NextResponse.json({ success: false, error: errorMessage }, { status: 404 })
    }
    
    if (errorMessage.includes('cannot be completed yet')) {
      return NextResponse.json({ success: false, error: errorMessage }, { status: 400 })
    }
    
    logger.error(`[${requestId}] Focus complete error`, error)
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 })
  }
}
