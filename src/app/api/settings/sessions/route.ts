/**
 * Sessions API Routes
 * GET /api/settings/sessions - Get active sessions
 * DELETE /api/settings/sessions - Revoke all sessions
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

    const sessions = await SettingsService.getSessions(authResult.context.userId)

    return NextResponse.json({ sessions })
  } catch (error) {
    logger.error(`[${requestId}] Sessions GET error`, error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function DELETE(req: NextRequest) {
  const requestId = generateRequestId()
  logger.request(req, requestId)

  try {
    const authResult = await validateAuth(req)
    if (!authResult.success || !authResult.context) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const rateLimitResult = await rateLimit(req, 'sensitive')
    if (!rateLimitResult.allowed) {
      return NextResponse.json({ error: 'Rate limit exceeded' }, { status: 429 })
    }

    await SettingsService.revokeAllSessions(authResult.context.userId)

    return NextResponse.json({ message: 'All sessions revoked' })
  } catch (error) {
    logger.error(`[${requestId}] Sessions DELETE error`, error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

