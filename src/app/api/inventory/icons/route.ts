/**
 * Unlocked Icons API Route
 * GET /api/inventory/icons - Get user's unlocked icons
 */

export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from 'next/server'
import { validateAuth } from '@/lib/middleware/auth'
import { rateLimit, getRateLimitHeaders } from '@/lib/middleware/rate-limit'
import { shopService } from '@/lib/services/shop-service'

// Default icons available to all users
const DEFAULT_ICONS = [
  'check', 'star', 'heart', 'flame', 'target', 'book', 'coffee', 'sun', 'moon',
  'bell', 'calendar', 'clock', 'flag', 'home', 'user', 'settings', 'search',
  'plus', 'minus', 'x', 'arrow-right', 'arrow-left', 'arrow-up', 'arrow-down',
]

export async function GET(request: NextRequest) {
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

    const { userId } = authResult.context!

    const result = await shopService.getUnlockedIcons(userId)

    // Combine default icons with unlocked icons
    const allIcons = [...DEFAULT_ICONS, ...(result.data || [])]
    const uniqueIcons = Array.from(new Set(allIcons))

    return NextResponse.json(
      { 
        success: true, 
        data: {
          default: DEFAULT_ICONS,
          unlocked: result.data || [],
          all: uniqueIcons,
        }
      },
      { headers: getRateLimitHeaders(rateLimitResult) }
    )
  } catch (error) {
    console.error('Unlocked icons GET error:', error)
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 })
  }
}

