/**
 * Data Export API
 * POST /api/settings/export - Export user data
 */

export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from 'next/server'
import { validateAuth } from '@/lib/middleware/auth'
import { rateLimit } from '@/lib/middleware/rate-limit'
import { logger, generateRequestId } from '@/lib/middleware/logging'
import { SettingsService } from '@/lib/services/settings-service'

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
    const { export_type = 'all', format = 'json' } = body

    const data = await SettingsService.exportData(
      authResult.context.userId,
      export_type,
      format
    )

    return NextResponse.json({ data, format, export_type })
  } catch (error) {
    logger.error(`[${requestId}] Export error`, error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

