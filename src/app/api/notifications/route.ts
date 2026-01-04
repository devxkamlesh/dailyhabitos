/**
 * Notifications API Routes
 * GET /api/notifications - Get user's notifications
 * DELETE /api/notifications - Clear all notifications
 */

export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from 'next/server'
import { validateAuth } from '@/lib/middleware/auth'
import { rateLimit } from '@/lib/middleware/rate-limit'
import { logger, generateRequestId } from '@/lib/middleware/logging'
import { NotificationService } from '@/lib/services/notification-service'

export async function GET(req: NextRequest) {
  const requestId = generateRequestId()
      let userId: string | undefined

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

    userId = authResult.context.userId

    const { searchParams } = new URL(req.url)
    const limit = parseInt(searchParams.get('limit') || '50', 10)

    const [notifications, unreadCount, settings] = await Promise.all([
      NotificationService.getNotifications(userId, limit),
      NotificationService.getUnreadCount(userId),
      NotificationService.getSettings(userId),
    ])

    return NextResponse.json({
      notifications,
      unreadCount,
      settings,
    })
  } catch (error: any) {
    logger.error(`[${requestId}] Notifications GET error`, error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function DELETE(req: NextRequest) {
  const requestId = generateRequestId()
      let userId: string | undefined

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

    userId = authResult.context.userId
    await NotificationService.deleteAll(userId)

    return NextResponse.json({
      success: true,
      message: 'All notifications cleared',
    })
  } catch (error: any) {
    logger.error(`[${requestId}] Notifications DELETE error`, error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

