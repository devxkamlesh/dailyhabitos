/**
 * 2FA Status API Route
 * GET /api/auth/2fa/status - Get 2FA status for current user
 * 
 * Returns whether 2FA is enabled and backup codes remaining
 */

export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from 'next/server'
import { validateAuth } from '@/lib/middleware/auth'
import { twoFactorService } from '@/lib/services/two-factor-service'

export async function GET(request: NextRequest) {
  try {
    // Authenticate user
    const authResult = await validateAuth(request)
    if (!authResult.success || !authResult.context) {
      return NextResponse.json(
        { success: false, error: authResult.error || 'Unauthorized' },
        { status: authResult.status || 401 }
      )
    }

    const { userId } = authResult.context

    // Get 2FA status
    const result = await twoFactorService.getStatus(userId)

    if (!result.success) {
      return NextResponse.json(
        { success: false, error: result.error },
        { status: 500 }
      )
    }

    return NextResponse.json({
      success: true,
      data: result.data,
    })
  } catch (error) {
    console.error('2FA status error:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to get 2FA status' },
      { status: 500 }
    )
  }
}
