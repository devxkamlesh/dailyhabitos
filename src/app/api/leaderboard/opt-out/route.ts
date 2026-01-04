/**
 * Leaderboard Opt-out API
 * PUT /api/leaderboard/opt-out - Toggle leaderboard visibility
 */

export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from 'next/server'
import { validateAuth } from '@/lib/middleware/auth'
import { rateLimit } from '@/lib/middleware/rate-limit'
import { logger, generateRequestId } from '@/lib/middleware/logging'
import { SocialService } from '@/lib/services/social-service'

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
    const { show_on_leaderboard } = body

    if (typeof show_on_leaderboard !== 'boolean') {
      return NextResponse.json({ error: 'show_on_leaderboard must be a boolean' }, { status: 400 })
    }

    await SocialService.updateLeaderboardVisibility(authResult.context.userId, show_on_leaderboard)

    return NextResponse.json({
      message: show_on_leaderboard ? 'You are now visible on leaderboards' : 'You are now hidden from leaderboards',
      show_on_leaderboard,
    })
  } catch (error) {
    logger.error(`[${requestId}] Leaderboard opt-out error`, error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

