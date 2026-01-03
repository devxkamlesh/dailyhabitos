/**
 * Feature Check API
 * GET /api/features/check?key=page_journal - Check if feature is accessible
 */

export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from 'next/server'
import { validateAuth } from '@/lib/middleware/auth'
import { featureFlagService } from '@/lib/services/feature-flag-service'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const featureKey = searchParams.get('key')

    if (!featureKey) {
      return NextResponse.json(
        { success: false, error: 'Feature key is required' },
        { status: 400 }
      )
    }

    // Get user ID if authenticated
    let userId: string | undefined
    const authResult = await validateAuth(request)
    if (authResult.success && authResult.context) {
      userId = authResult.context.userId
    }

    const result = await featureFlagService.checkAccess(featureKey, userId)

    if (!result.success) {
      return NextResponse.json({ success: false, error: result.error }, { status: 500 })
    }

    return NextResponse.json({ success: true, data: result.data })
  } catch (error) {
    console.error('Feature check error:', error)
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 })
  }
}
