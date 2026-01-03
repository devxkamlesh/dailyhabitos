/**
 * Password Change API
 * POST /api/settings/password - Change password
 */

export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from 'next/server'
import { validateAuth } from '@/lib/middleware/auth'
import { rateLimit } from '@/lib/middleware/rate-limit'
import { logger, generateRequestId } from '@/lib/middleware/logging'
import { SettingsService } from '@/lib/services/settings-service'

export async function POST(req: NextRequest) {
  const requestId = generateRequestId()
  logger.request(req, requestId)

  try {
    const authResult = await validateAuth(req)
    if (!authResult.success || !authResult.context) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })
    }

    const rateLimitResult = await rateLimit(req, 'sensitive')
    if (!rateLimitResult.allowed) {
      return NextResponse.json({ success: false, error: 'Rate limit exceeded' }, { status: 429 })
    }

    const body = await req.json()
    const { new_password, confirm_password } = body

    if (!new_password || new_password.length < 8) {
      return NextResponse.json({ success: false, error: 'Password must be at least 8 characters' }, { status: 400 })
    }

    if (new_password !== confirm_password) {
      return NextResponse.json({ success: false, error: 'Passwords do not match' }, { status: 400 })
    }

    try {
      await SettingsService.changePassword(new_password)
      return NextResponse.json({ success: true, message: 'Password changed successfully' })
    } catch (err: any) {
      logger.error(`[${requestId}] Password change failed`, err)
      // Return the actual Supabase error message
      const errorMessage = err?.message || 'Failed to change password'
      // Common Supabase auth errors
      if (errorMessage.includes('should be at least')) {
        return NextResponse.json({ success: false, error: 'Password should be at least 6 characters' }, { status: 400 })
      }
      if (errorMessage.includes('same as')) {
        return NextResponse.json({ success: false, error: 'New password must be different from current password' }, { status: 400 })
      }
      return NextResponse.json({ success: false, error: errorMessage }, { status: 400 })
    }
  } catch (error) {
    logger.error(`[${requestId}] Password change error`, error)
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 })
  }
}

