/**
 * Focus Session Cancel API Route
 * POST /api/focus/[id]/cancel - Cancel/abandon an active focus session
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

    // Cancel session
    await FocusService.cancelSession(authResult.context.userId, sessionId)

    return NextResponse.json({
      success: true,
      data: {
        message: 'Session cancelled',
      },
    })
  } catch (error) {
    logger.error(`[${requestId}] Focus cancel error`, error)
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 })
  }
}
