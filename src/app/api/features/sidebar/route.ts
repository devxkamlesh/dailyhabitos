/**
 * Sidebar Features API
 * GET /api/features/sidebar - Get all sidebar features with access status
 */

export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from 'next/server'
import { validateAuth } from '@/lib/middleware/auth'
import { featureFlagService } from '@/lib/services/feature-flag-service'

export async function GET(request: NextRequest) {
  try {
    // Get user ID if authenticated
    let userId: string | undefined
    const authResult = await validateAuth(request)
    if (authResult.success && authResult.context) {
      userId = authResult.context.userId
    }

    const result = await featureFlagService.getSidebarFeatures(userId)

    if (!result.success) {
      return NextResponse.json({ success: false, error: result.error }, { status: 500 })
    }

    return NextResponse.json({ success: true, data: result.data })
  } catch (error) {
    console.error('Sidebar features error:', error)
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 })
  }
}
