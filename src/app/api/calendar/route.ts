/**
 * Calendar API Routes
 * GET /api/calendar - Get calendar data for a month
 */

export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from 'next/server'
import { validateAuth } from '@/lib/middleware/auth'
import { rateLimit } from '@/lib/middleware/rate-limit'
import { logger, generateRequestId } from '@/lib/middleware/logging'
import { SocialService } from '@/lib/services/social-service'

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
    const year = parseInt(searchParams.get('year') || new Date().getFullYear().toString(), 10)
    const month = parseInt(searchParams.get('month') || new Date().getMonth().toString(), 10)

    const calendarData = await SocialService.getCalendarData(userId, year, month)

    return NextResponse.json({
      success: true,
      data: {
        year,
        month,
        data: calendarData,
      },
    })
  } catch (error: any) {
    logger.error(`[${requestId}] Calendar API error`, error)
    return NextResponse.json({
      success: true,
      data: {
        year: new Date().getFullYear(),
        month: new Date().getMonth(),
        data: {},
      },
    })
  }
}

