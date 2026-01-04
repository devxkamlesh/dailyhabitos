/**
 * Notification Settings API Routes
 * GET /api/notifications/settings - Get notification settings
 * PUT /api/notifications/settings - Update notification settings
 */

export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { validateAuth } from '@/lib/middleware/auth'
import { rateLimit } from '@/lib/middleware/rate-limit'
import { logger, generateRequestId } from '@/lib/middleware/logging'
import { NotificationService } from '@/lib/services/notification-service'

const updateSettingsSchema = z.object({
  habit_reminders: z.boolean().optional(),
  streak_warnings: z.boolean().optional(),
  friend_activity: z.boolean().optional(),
  achievements: z.boolean().optional(),
  email_notifications: z.boolean().optional(),
  push_notifications: z.boolean().optional(),
  quiet_hours_start: z.string().nullable().optional(),
  quiet_hours_end: z.string().nullable().optional(),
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

    const settings = await NotificationService.getSettings(authResult.context.userId)

    return NextResponse.json({ settings })
  } catch (error) {
    logger.error(`[${requestId}] Notification settings GET error`, error)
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
    const validation = updateSettingsSchema.safeParse(body)
    if (!validation.success) {
      return NextResponse.json({ error: 'Invalid request body', details: validation.error.errors }, { status: 400 })
    }

    const settings = await NotificationService.updateSettings(authResult.context.userId, validation.data)

    return NextResponse.json({
      settings,
      message: 'Settings updated',
    })
  } catch (error) {
    logger.error(`[${requestId}] Notification settings PUT error`, error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

