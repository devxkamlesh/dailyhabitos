/**
 * Feature Check API
 * GET /api/features/check?key=page_journal - Check if feature is accessible
 */

export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from 'next/server'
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

    const result = await featureFlagService.checkAccess(featureKey)

    if (!result.success) {
      return NextResponse.json({ success: false, error: result.error }, { status: 500 })
    }

    return NextResponse.json({ success: true, data: result.data })
  } catch (error) {
    console.error('Feature check error:', error)
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 })
  }
}
