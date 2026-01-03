/**
 * Mark All Notifications Read API Route
 * POST /api/notifications/read-all - Mark all notifications as read
 */

export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from 'next/server'
import { validateAuth } from '@/lib/middleware/auth'
import { rateLimit } from '@/lib/middleware/rate-limit'
import { logger, generateRequestId } from '@/lib/middleware/logging'
import { NotificationService } from '@/lib/services/notification-service'

export async function POST(req: NextRequest) {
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

    await NotificationService.markAllAsRead(authResult.context.userId)

    return NextResponse.json({
      success: true,
      message: 'All notifications marked as read',
    })
  } catch (error) {
    logger.error(`[${requestId}] Mark all read error`, error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

