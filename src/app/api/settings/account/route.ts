/**
 * Account Deletion API
 * POST /api/settings/account - Request account deletion
 * DELETE /api/settings/account - Cancel deletion request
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

    const deletionRequest = await SettingsService.getDeletionRequest(authResult.context.userId)

    return NextResponse.json({ deletionRequest })
  } catch (error) {
    logger.error(`[${requestId}] Account GET error`, error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function POST(req: NextRequest) {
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

    const body = await req.json()
    const { reason } = body

    const result = await SettingsService.requestAccountDeletion(authResult.context.userId, reason)

    return NextResponse.json({
      message: 'Account deletion scheduled',
      scheduled_at: result.scheduledAt
    })
  } catch (error) {
    logger.error(`[${requestId}] Account deletion request error`, error)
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

    await SettingsService.cancelAccountDeletion(authResult.context.userId)

    return NextResponse.json({ message: 'Account deletion cancelled' })
  } catch (error) {
    logger.error(`[${requestId}] Account deletion cancel error`, error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

