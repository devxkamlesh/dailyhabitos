/**
 * 2FA Setup API Route
 * POST /api/auth/2fa/setup - Initialize 2FA setup
 * 
 * Returns QR code, secret, and backup codes for user to configure authenticator app
 */

export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from 'next/server'
import { validateAuth } from '@/lib/middleware/auth'
import { twoFactorService } from '@/lib/services/two-factor-service'

export async function POST(request: NextRequest) {
  try {
    // Authenticate user
    const authResult = await validateAuth(request)
    if (!authResult.success || !authResult.context) {
      return NextResponse.json(
        { success: false, error: authResult.error || 'Unauthorized' },
        { status: authResult.status || 401 }
      )
    }

    const { userId, user } = authResult.context

    // Initialize 2FA setup
    const result = await twoFactorService.setup(userId, user.email)

    if (!result.success) {
      return NextResponse.json(
        { success: false, error: result.error },
        { status: 400 }
      )
    }

    return NextResponse.json({
      success: true,
      data: {
        qrCode: result.data!.qrCode,
        secret: result.data!.secret,
        backupCodes: result.data!.backupCodes,
        uri: result.data!.uri,
      },
    })
  } catch (error) {
    console.error('2FA setup error:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to setup 2FA' },
      { status: 500 }
    )
  }
}
