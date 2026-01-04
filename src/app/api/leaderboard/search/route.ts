/**
 * Leaderboard Search API
 * GET /api/leaderboard/search - Search user on leaderboard
 */

export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from 'next/server'
import { validateAuth } from '@/lib/middleware/auth'
import { rateLimit } from '@/lib/middleware/rate-limit'
import { logger, generateRequestId } from '@/lib/middleware/logging'
import { SocialService } from '@/lib/services/social-service'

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

    const { searchParams } = new URL(req.url)
    const query = searchParams.get('q')
    const sortBy = (searchParams.get('sort_by') || 'xp') as 'xp' | 'streak' | 'level'

    if (!query || query.length < 2) {
      return NextResponse.json({ error: 'Search query must be at least 2 characters' }, { status: 400 })
    }

    const results = await SocialService.searchLeaderboardUser(query, sortBy)

    return NextResponse.json({ results, query, sortBy })
  } catch (error) {
    logger.error(`[${requestId}] Leaderboard search error`, error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

