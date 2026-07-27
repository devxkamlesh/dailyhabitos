/**
 * Interview Prep Module API Route
 * GET /api/my-roadmap/modules/[slug] - every topic in a module with user state
 */

export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from 'next/server'
import { validateAuth } from '@/lib/middleware/auth'
import { rateLimit, getRateLimitHeaders } from '@/lib/middleware/rate-limit'
import { logger, generateRequestId } from '@/lib/middleware/logging'
import { interviewPrepService } from '@/lib/services/interview-prep-service'

export async function GET(request: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  const requestId = generateRequestId()
  let userId: string | undefined

  try {
    const rateLimitResult = await rateLimit(request, 'api')
    if (!rateLimitResult.allowed) {
      return NextResponse.json({ success: false, error: 'Too many requests' }, { status: 429, headers: getRateLimitHeaders(rateLimitResult) })
    }

    const authResult = await validateAuth(request)
    if (!authResult.success) {
      return NextResponse.json({ success: false, error: authResult.error }, { status: authResult.status || 401 })
    }

    userId = authResult.context!.userId
    logger.request(request, requestId, userId)

    const { slug } = await params
    const result = await interviewPrepService.getModuleTopics(userId, slug)

    if (!result.success) {
      const status = result.error === 'Unknown module' ? 404 : 500
      return NextResponse.json({ success: false, error: result.error }, { status })
    }

    return NextResponse.json({ success: true, data: result.data }, { headers: getRateLimitHeaders(rateLimitResult) })
  } catch (error: any) {
    logger.error('Interview prep module GET error', error)
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 })
  }
}
