/**
 * Current User API Route
 * GET /api/auth/me - Get current authenticated user
 */

export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from 'next/server'
import { validateAuth } from '@/lib/middleware/auth'
import { rateLimit, getRateLimitHeaders } from '@/lib/middleware/rate-limit'

export async function GET(request: NextRequest) {
      let userId: string | undefined

  try {
    // Rate limiting
    const rateLimitResult = await rateLimit(request, 'api')
    if (!rateLimitResult.allowed) {
      return NextResponse.json(
        { success: false, error: 'Too many requests' },
        { status: 429, headers: getRateLimitHeaders(rateLimitResult) }
      )
    }

    // Authentication
    const authResult = await validateAuth(request)
    if (!authResult.success) {
      return NextResponse.json(
        { success: false, error: authResult.error },
        { status: authResult.status || 401 }
      )
    }

    const { user } = authResult.context!
    userId = user.id

    return NextResponse.json(
      {
        success: true,
        data: {
          id: user.id,
          email: user.email,
          fullName: user.fullName,
          avatarUrl: user.avatarUrl,
          plan: user.plan,
          isAdmin: user.isAdmin,
        },
      },
      { headers: getRateLimitHeaders(rateLimitResult) }
    )
  } catch (error: any) {
    console.error('Get current user error:', error)
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 })
  }
}

