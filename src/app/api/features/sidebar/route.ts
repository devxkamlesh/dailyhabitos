/**
 * Sidebar Features API
 * GET /api/features/sidebar - Get all sidebar features with access status
 */

export const dynamic = 'force-dynamic'

import { NextResponse } from 'next/server'
import { featureFlagService } from '@/lib/services/feature-flag-service'

export async function GET() {
  try {
    const result = await featureFlagService.getSidebarFeatures()

    if (!result.success) {
      return NextResponse.json({ success: false, error: result.error }, { status: 500 })
    }

    return NextResponse.json({ success: true, data: result.data })
  } catch (error) {
    console.error('Sidebar features error:', error)
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 })
  }
}
