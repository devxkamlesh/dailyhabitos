/**
 * Login API Route
 * POST /api/auth/login - Login with email/password
 */

export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from 'next/server'
import { createServerClient } from '@supabase/ssr'
import { rateLimit, getRateLimitHeaders } from '@/lib/middleware/rate-limit'
import { validate, loginSchema } from '@/lib/validation'

export async function POST(request: NextRequest) {
  try {
    // Rate limiting (stricter for auth)
    const rateLimitResult = await rateLimit(request, 'auth')
    if (!rateLimitResult.allowed) {
      return NextResponse.json(
        { success: false, error: 'Too many login attempts. Please try again later.' },
        { status: 429, headers: getRateLimitHeaders(rateLimitResult) }
      )
    }

    const body = await request.json()

    // Validate input
    const validation = validate(loginSchema, body)
    if (!validation.success) {
      return NextResponse.json(
        { success: false, error: validation.errors.join(', ') },
        { status: 400 }
      )
    }

    const { email, password } = validation.data

    // Create response to set cookies on
    let response = NextResponse.json({ success: false })

    // Create Supabase client with cookie handling
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          getAll() {
            return request.cookies.getAll()
          },
          setAll(cookiesToSet) {
            cookiesToSet.forEach(({ name, value, options }) => {
              response.cookies.set(name, value, options)
            })
          },
        },
      }
    )

    // Attempt login
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    })

    if (error) {
      return NextResponse.json(
        { success: false, error: 'Invalid email or password' },
        { status: 401 }
      )
    }

    // Check if user is banned (V2 schema)
    const { data: userData } = await supabase
      .from('user')
      .select('is_banned, ban_reason')
      .eq('id', data.user.id)
      .single()

    if (userData?.is_banned) {
      // Sign out the banned user
      await supabase.auth.signOut()
      return NextResponse.json(
        { success: false, error: `Account suspended: ${userData.ban_reason || 'Contact support'}` },
        { status: 403 }
      )
    }

    // Check if user has 2FA enabled
    const { twoFactorService } = await import('@/lib/services/two-factor-service')
    const has2FA = await twoFactorService.isEnabled(data.user.id)

    if (has2FA) {
      // User has 2FA enabled - require 2FA validation
      // Return success but indicate 2FA is required
      return NextResponse.json(
        {
          success: true,
          requiresTwoFactor: true,
          data: {
            user: {
              id: data.user.id,
              email: data.user.email,
            },
            // Don't return full session yet - wait for 2FA validation
          },
        },
        { headers: getRateLimitHeaders(rateLimitResult) }
      )
    }

    // Create successful response with cookies
    response = NextResponse.json(
      {
        success: true,
        data: {
          user: {
            id: data.user.id,
            email: data.user.email,
          },
          session: {
            accessToken: data.session.access_token,
            refreshToken: data.session.refresh_token,
            expiresAt: data.session.expires_at,
          },
        },
      },
      { headers: getRateLimitHeaders(rateLimitResult) }
    )

    // Re-apply cookies to the new response
    const supabaseForCookies = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          getAll() {
            return request.cookies.getAll()
          },
          setAll(cookiesToSet) {
            cookiesToSet.forEach(({ name, value, options }) => {
              response.cookies.set(name, value, options)
            })
          },
        },
      }
    )

    // This will set the auth cookies
    await supabaseForCookies.auth.signInWithPassword({ email, password })

    return response
  } catch (error) {
    console.error('Login error:', error)
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 })
  }
}

