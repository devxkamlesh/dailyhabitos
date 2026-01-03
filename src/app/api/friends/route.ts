/**
 * Friends API Routes
 * GET /api/friends - Get user's friends list
 * POST /api/friends - Send friend request
 */

export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { validateAuth } from '@/lib/middleware/auth'
import { rateLimit } from '@/lib/middleware/rate-limit'
import { logger, generateRequestId } from '@/lib/middleware/logging'
import { SocialService } from '@/lib/services/social-service'

const sendRequestSchema = z.object({
  userIdOrEmail: z.string().min(1),
})

export async function GET(req: NextRequest) {
  const requestId = generateRequestId()
  logger.request(req, requestId)

  try {
    // Auth check
    const authResult = await validateAuth(req)
    if (!authResult.success || !authResult.context) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })
    }

    // Rate limit
    const rateLimitResult = await rateLimit(req, 'api')
    if (!rateLimitResult.allowed) {
      return NextResponse.json({ success: false, error: 'Rate limit exceeded' }, { status: 429 })
    }

    const [friends, requests, sentRequests] = await Promise.all([
      SocialService.getFriends(authResult.context.userId),
      SocialService.getFriendRequests(authResult.context.userId),
      SocialService.getSentRequests(authResult.context.userId),
    ])

    logger.info(`[${requestId}] Friends GET - friends: ${friends.length}, requests: ${requests.length}, sent: ${sentRequests.length}`)

    return NextResponse.json({
      success: true,
      data: {
        friends,
        requests,
        sentRequests,
        count: friends.length,
        pendingCount: requests.length,
        sentCount: sentRequests.length,
      }
    })
  } catch (error) {
    logger.error(`[${requestId}] Friends GET error`, error)
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 })
  }
}

export async function POST(req: NextRequest) {
  const requestId = generateRequestId()
  logger.request(req, requestId)

  try {
    // Auth check
    const authResult = await validateAuth(req)
    if (!authResult.success || !authResult.context) {
      logger.error(`[${requestId}] Friends POST - Unauthorized`)
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })
    }

    // Rate limit
    const rateLimitResult = await rateLimit(req, 'api')
    if (!rateLimitResult.allowed) {
      return NextResponse.json({ success: false, error: 'Rate limit exceeded' }, { status: 429 })
    }

    // Validate body
    const body = await req.json()
    logger.info(`[${requestId}] Friends POST - Body: ${JSON.stringify(body)}`)
    
    const validation = sendRequestSchema.safeParse(body)
    if (!validation.success) {
      logger.error(`[${requestId}] Friends POST - Invalid body: ${JSON.stringify(validation.error.errors)}`)
      return NextResponse.json({ success: false, error: 'Invalid request body', details: validation.error.errors }, { status: 400 })
    }

    logger.info(`[${requestId}] Friends POST - Sending request from ${authResult.context.userId} to ${validation.data.userIdOrEmail}`)
    const result = await SocialService.sendFriendRequest(authResult.context.userId, validation.data.userIdOrEmail)

    if (!result.success) {
      logger.error(`[${requestId}] Friends POST - Failed: ${result.error}`)
      return NextResponse.json({ success: false, error: result.error }, { status: 400 })
    }

    logger.info(`[${requestId}] Friends POST - Success`)
    return NextResponse.json({ success: true, message: 'Friend request sent' })
  } catch (error) {
    logger.error(`[${requestId}] Friends POST error`, error)
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 })
  }
}

