/**
 * Focus Settings API Routes
 * GET /api/focus/settings - Get focus timer settings
 * PUT /api/focus/settings - Update focus timer settings
 */

export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { validateAuth } from '@/lib/middleware/auth'
import { rateLimit } from '@/lib/middleware/rate-limit'
import { logger, generateRequestId } from '@/lib/middleware/logging'
import { FocusService } from '@/lib/services/focus-service'

const updateSettingsSchema = z.object({
  focus_duration: z.number().min(1).max(120).optional(),
  short_break_duration: z.number().min(1).max(30).optional(),
  long_break_duration: z.number().min(1).max(60).optional(),
  sessions_until_long_break: z.number().min(1).max(10).optional(),
  auto_start_breaks: z.boolean().optional(),
  auto_start_focus: z.boolean().optional(),
  notification_sound: z.boolean().optional(),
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

    const settings = await FocusService.getSettings(authResult.context.userId)

    return NextResponse.json({ settings })
  } catch (error) {
    logger.error(`[${requestId}] Focus settings GET error`, error)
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

    const settings = await FocusService.updateSettings(authResult.context.userId, validation.data)

    return NextResponse.json({
      settings,
      message: 'Settings updated',
    })
  } catch (error) {
    logger.error(`[${requestId}] Focus settings PUT error`, error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

