/**
 * Friend Comparison API
 * GET /api/social-leaderboard/compare/[friendId] - Compare stats with a friend
 */

export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from 'next/server'
import { validateAuth } from '@/lib/middleware/auth'
import { rateLimit } from '@/lib/middleware/rate-limit'
import { logger, generateRequestId } from '@/lib/middleware/logging'
import { SocialService } from '@/lib/services/social-service'

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ friendId: string }> }
) {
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

    const { friendId } = await params

    if (!friendId) {
      return NextResponse.json({ error: 'Friend ID is required' }, { status: 400 })
    }

    const comparison = await SocialService.compareFriends(authResult.context.userId, friendId)

    return NextResponse.json(comparison)
  } catch (error) {
    logger.error(`[${requestId}] Friend comparison error`, error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
