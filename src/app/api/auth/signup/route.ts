/**
 * Signup API Route (V2 Schema)
 * POST /api/auth/signup - Create new account
 */

export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { rateLimit, getRateLimitHeaders } from '@/lib/middleware/rate-limit'
import { validate, signupSchema } from '@/lib/validation'
import { env } from '@/lib/config/env'

// Generate username from name
function generateUsername(fullName: string, email: string): string {
  if (!fullName || fullName.trim() === '') {
    return email.split('@')[0].toLowerCase().replace(/[^a-z0-9_]/g, '')
  }
  const nameParts = fullName.trim().split(/\s+/)
  if (nameParts.length >= 2) {
    return `${nameParts[0]}${nameParts[nameParts.length - 1]}`.toLowerCase().replace(/[^a-z0-9_]/g, '')
  }
  return nameParts[0].toLowerCase().replace(/[^a-z0-9_]/g, '')
}

// Ensure username is unique
async function ensureUniqueUsername(supabase: any, baseUsername: string): Promise<string> {
  let username = baseUsername.slice(0, 20)
  let attempts = 0
  while (attempts < 5) {
    const { data: existing } = await supabase
      .from('user_profile')
      .select('user_id')
      .eq('username', username)
      .single()
    if (!existing) return username
    username = `${baseUsername.slice(0, 15)}${Math.floor(Math.random() * 9999)}`
    attempts++
  }
  return `${baseUsername.slice(0, 14)}${Date.now().toString().slice(-6)}`
}

export async function POST(request: NextRequest) {
  try {
    // Rate limiting (stricter for auth)
    const rateLimitResult = await rateLimit(request, 'auth')
    if (!rateLimitResult.allowed) {
      return NextResponse.json(
        { success: false, error: 'Too many signup attempts. Please try again later.' },
        { status: 429, headers: getRateLimitHeaders(rateLimitResult) }
      )
    }

    const body = await request.json()

    // Validate input
    const validation = validate(signupSchema, body)
    if (!validation.success) {
      return NextResponse.json(
        { success: false, error: validation.errors.join(', ') },
        { status: 400 }
      )
    }

    const { email, password, fullName } = validation.data

    // Create Supabase client
    const supabase = createClient(env.SUPABASE_URL, env.SUPABASE_ANON_KEY)

    // Create user
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: fullName,
        },
      },
    })

    if (error) {
      // Handle specific errors
      if (error.message.includes('already registered')) {
        return NextResponse.json(
          { success: false, error: 'An account with this email already exists' },
          { status: 409 }
        )
      }
      return NextResponse.json(
        { success: false, error: error.message },
        { status: 400 }
      )
    }

    if (!data.user) {
      return NextResponse.json(
        { success: false, error: 'Failed to create account' },
        { status: 500 }
      )
    }

    // Create profile using service role client
    const serviceClient = createClient(
      env.SUPABASE_URL,
      env.SUPABASE_SERVICE_KEY || env.SUPABASE_ANON_KEY
    )

    // Generate unique username
    const baseUsername = generateUsername(fullName, email)
    const username = await ensureUniqueUsername(serviceClient, baseUsername)

    // Create user record
    const { error: userError } = await serviceClient.from('user').upsert({
      id: data.user.id,
      email: data.user.email,
      created_at: new Date().toISOString(),
    }, { onConflict: 'id' })

    if (userError) {
      console.error('User creation error:', userError)
    }

    // Create user_profile with all fields including onboarding
    const { error: profileError } = await serviceClient.from('user_profile').upsert({
      user_id: data.user.id,
      username: username,
      display_name: fullName,
      bio: null,
      avatar_url: null,
      avatar_config: { style: 'adventurer', seed: username },
      timezone: 'UTC',
      social_links: {},
      privacy_level: 'public',
      show_on_leaderboard: true,
      is_public: true,
      // Initialize onboarding fields for new users
      onboarding_completed: false,
      onboarding_completed_at: null,
      tutorial_completed: false,
      tutorial_completed_at: null,
      onboarding_version: null,
    }, { onConflict: 'user_id' })

    if (profileError) {
      console.error('Profile creation error:', profileError)
    }

    // Initialize reward_balance
    const { error: rewardsError } = await serviceClient.from('reward_balance').upsert({
      user_id: data.user.id,
      xp: 0,
      total_xp: 0,
      coins: 100,
      gems: 0,
      level: 1,
      version: 1,
    }, { onConflict: 'user_id' })

    if (rewardsError) {
      console.error('Rewards creation error:', rewardsError)
    }

    // Initialize user_setting
    const { error: settingsError } = await serviceClient.from('user_setting').upsert({
      user_id: data.user.id,
      theme: 'system',
      language: 'en',
      notifications_enabled: true,
      email_notifications: true,
      sound_enabled: true,
      haptic_enabled: true,
    }, { onConflict: 'user_id' })

    if (settingsError) {
      console.error('Settings creation error:', settingsError)
    }

    return NextResponse.json(
      {
        success: true,
        data: {
          user: {
            id: data.user.id,
            email: data.user.email,
          },
          message: data.session
            ? 'Account created successfully'
            : 'Please check your email to verify your account',
        },
      },
      { status: 201, headers: getRateLimitHeaders(rateLimitResult) }
    )
  } catch (error) {
    console.error('Signup error:', error)
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 })
  }
}
