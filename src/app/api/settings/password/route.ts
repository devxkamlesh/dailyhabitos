/**
 * POST /api/settings/password - change password from the settings page
 *
 * Now requires the current password. The Supabase version accepted a session plus
 * a new password, so anyone who reached an unlocked browser could take the account
 * over. Every other device is signed out on success.
 */

export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { changePassword, signOutEverywhereElse } from '@/lib/auth/service'
import { sessionCookieName } from '@/lib/auth/session'
import { assertSameOrigin } from '@/lib/auth/request'
import { validateAuth } from '@/lib/middleware/auth'
import { rateLimit } from '@/lib/middleware/rate-limit'
import { logger, generateRequestId } from '@/lib/middleware/logging'

const MIN_LENGTH = 10

const schema = z
  .object({
    // No minimum: a Google-only account has no current password. changePassword
    // checks the stored hash to decide whether one is actually required.
    current_password: z.string().max(200),
    new_password: z.string().min(MIN_LENGTH).max(200),
    confirm_password: z.string().min(1).max(200),
  })
  .refine((value) => value.new_password === value.confirm_password, {
    message: 'Passwords do not match',
    path: ['confirm_password'],
  })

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

    if (assertSameOrigin(req)) {
      return NextResponse.json({ success: false, error: 'Request rejected' }, { status: 403 })
    }

    const body = await req.json().catch(() => null)
    const parsed = schema.safeParse(body)
    if (!parsed.success) {
      const message = parsed.error.errors[0]?.message?.includes('match')
        ? 'Passwords do not match'
        : `Password must be at least ${MIN_LENGTH} characters`
      return NextResponse.json({ success: false, error: message }, { status: 400 })
    }

    const userId = authResult.context.userId
    const result = await changePassword(userId, parsed.data.current_password, parsed.data.new_password)

    if (!result.success) {
      if (result.error === 'weak_password') {
        return NextResponse.json(
          { success: false, error: `Password must be at least ${MIN_LENGTH} characters` },
          { status: 400 }
        )
      }
      return NextResponse.json(
        { success: false, error: 'Your current password is not correct' },
        { status: 400 }
      )
    }

    await signOutEverywhereElse(userId, req.cookies.get(sessionCookieName())?.value)

    return NextResponse.json({
      success: true,
      message: 'Password changed. Other devices have been signed out.',
    })
  } catch (error) {
    logger.error(`[${requestId}] Password change error`, error)
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 })
  }
}
