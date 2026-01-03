/**
 * Settings API Routes
 * GET /api/settings - Get user settings
 * PUT /api/settings - Update user settings
 */

export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from 'next/server'
import { validateAuth } from '@/lib/middleware/auth'
import { rateLimit } from '@/lib/middleware/rate-limit'
import { logger, generateRequestId } from '@/lib/middleware/logging'
import { SettingsService } from '@/lib/services/settings-service'

export async function GET(req: NextRequest) {
  const requestId = generateRequestId()
  logger.request(req, requestId)

  try {
    const authResult = await validateAuth(req)
    if (!authResult.success || !authResult.context) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const rateLimitResult = await rateLimit(req, 'api')
    if (!rateLimitResult.allowed) {
      return NextResponse.json({ error: 'Rate limit exceeded' }, { status: 429 })
    }

    const settings = await SettingsService.getSettings(authResult.context.userId)
    const accountInfo = await SettingsService.getAccountInfo(authResult.context.userId)

    return NextResponse.json({ settings, accountInfo })
  } catch (error) {
    logger.error(`[${requestId}] Settings GET error`, error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function PUT(req: NextRequest) {
  const requestId = generateRequestId()
  logger.request(req, requestId)

  try {
    const authResult = await validateAuth(req)
    if (!authResult.success || !authResult.context) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const rateLimitResult = await rateLimit(req, 'api')
    if (!rateLimitResult.allowed) {
      return NextResponse.json({ error: 'Rate limit exceeded' }, { status: 429 })
    }

    const body = await req.json()
    const settings = await SettingsService.updateSettings(authResult.context.userId, body)

    return NextResponse.json({ settings, message: 'Settings updated' })
  } catch (error) {
    logger.error(`[${requestId}] Settings PUT error`, error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

