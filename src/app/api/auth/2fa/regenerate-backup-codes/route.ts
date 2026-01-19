/**
 * 2FA Regenerate Backup Codes API Route
 * POST /api/auth/2fa/regenerate-backup-codes - Generate new backup codes
 * 
 * Requires valid TOTP code to regenerate (security measure)
 * Invalidates all existing backup codes
 */

export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from 'next/server'
import { validateAuth } from '@/lib/middleware/auth'
import { twoFactorService } from '@/lib/services/two-factor-service'
import { rateLimit, getRateLimitHeaders } from '@/lib/middleware/rate-limit'

export async function POST(request: NextRequest) {
  try {
    // Rate limiting
    const rateLimitResult = await rateLimit(request, 'auth')
    if (!rateLimitResult.allowed) {
      return NextResponse.json(
        { success: false, error: 'Too many attempts. Please try again later.' },
        { status: 429, headers: getRateLimitHeaders(rateLimitResult) }
      )
    }

    // Authenticate user
    const authResult = await validateAuth(request)
    if (!authResult.success || !authResult.context) {
      return NextResponse.json(
        { success: false, error: authResult.error || 'Unauthorized' },
        { status: authResult.status || 401 }
      )
    }

    const { userId } = authResult.context
    const body = await request.json()
    const { code } = body

    if (!code || typeof code !== 'string') {
      return NextResponse.json(
        { success: false, error: 'Code is required to regenerate backup codes' },
        { status: 400 }
      )
    }

    // Regenerate backup codes (validates code internally)
    const result = await twoFactorService.regenerateBackupCodes(userId, code)

    if (!result.success) {
      return NextResponse.json(
        { success: false, error: result.error },
        { status: 400, headers: getRateLimitHeaders(rateLimitResult) }
      )
    }

    return NextResponse.json(
      {
        success: true,
        data: {
          backupCodes: result.data,
        },
      },
      { headers: getRateLimitHeaders(rateLimitResult) }
    )
  } catch (error) {
    console.error('2FA regenerate backup codes error:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to regenerate backup codes' },
      { status: 500 }
    )
  }
}
