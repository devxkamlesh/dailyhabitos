/**
 * 2FA Verify API Route
 * POST /api/auth/2fa/verify - Verify TOTP code and enable 2FA
 * 
 * User must provide valid TOTP code from authenticator app to enable 2FA
 */

export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from 'next/server'
import { validateAuth } from '@/lib/middleware/auth'
import { twoFactorService } from '@/lib/services/two-factor-service'
import { rateLimit, getRateLimitHeaders } from '@/lib/middleware/rate-limit'

export async function POST(request: NextRequest) {
  try {
    // Rate limiting (strict for 2FA)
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
        { success: false, error: 'Code is required' },
        { status: 400 }
      )
    }

    // Get IP and user agent for audit log
    const ipAddress = request.headers.get('x-forwarded-for')?.split(',')[0] || 
                      request.headers.get('x-real-ip') || 'unknown'
    const userAgent = request.headers.get('user-agent') || 'unknown'

    // Verify code and enable 2FA
    const result = await twoFactorService.verify(userId, code, ipAddress, userAgent)

    if (!result.success) {
      return NextResponse.json(
        { success: false, error: result.error },
        { status: 400, headers: getRateLimitHeaders(rateLimitResult) }
      )
    }

    return NextResponse.json(
      {
        success: true,
        data: { enabled: true },
      },
      { headers: getRateLimitHeaders(rateLimitResult) }
    )
  } catch (error) {
    console.error('2FA verify error:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to verify 2FA' },
      { status: 500 }
    )
  }
}
