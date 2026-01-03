/**
 * Reset Password API Route
 * POST /api/auth/reset-password - Request password reset email
 */

export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { rateLimit, getRateLimitHeaders } from '@/lib/middleware/rate-limit'
import { validate, resetPasswordSchema } from '@/lib/validation'
import { env } from '@/lib/config/env'

export async function POST(request: NextRequest) {
  try {
    // Rate limiting (very strict for password reset)
    const rateLimitResult = await rateLimit(request, 'auth')
    if (!rateLimitResult.allowed) {
      return NextResponse.json(
        { success: false, error: 'Too many requests. Please try again later.' },
        { status: 429, headers: getRateLimitHeaders(rateLimitResult) }
      )
    }

    const body = await request.json()

    // Validate input
    const validation = validate(resetPasswordSchema, body)
    if (!validation.success) {
      return NextResponse.json(
        { success: false, error: validation.errors.join(', ') },
        { status: 400 }
      )
    }

    const { email } = validation.data

    // Create Supabase client
    const supabase = createClient(env.SUPABASE_URL, env.SUPABASE_ANON_KEY)

    // SECURITY: Validate origin against whitelist to prevent open redirect attacks
    const ALLOWED_ORIGINS = [
      env.APP_URL,
      'https://dailyhabitos.online',
      'https://www.dailyhabitos.online',
      'http://localhost:3000', // Development only
    ].filter(Boolean)
    
    const requestOrigin = request.headers.get('origin')
    const safeOrigin = requestOrigin && ALLOWED_ORIGINS.includes(requestOrigin) 
      ? requestOrigin 
      : env.APP_URL || ALLOWED_ORIGINS[0] || ''

    // Send password reset email
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${safeOrigin}/auth/callback?type=recovery`,
    })

    if (error) {
      console.error('Password reset error:', error)
      // Don't reveal if email exists or not
    }

    // Always return success to prevent email enumeration
    return NextResponse.json(
      {
        success: true,
        message: 'If an account exists with this email, you will receive a password reset link.',
      },
      { headers: getRateLimitHeaders(rateLimitResult) }
    )
  } catch (error) {
    console.error('Reset password error:', error)
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 })
  }
}

