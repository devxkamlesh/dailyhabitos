/**
 * Profile API Route
 * GET /api/profile - Get current user's profile
 * PUT /api/profile - Update profile
 */

export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { validateAuth } from '@/lib/middleware/auth'
import { rateLimit, getRateLimitHeaders } from '@/lib/middleware/rate-limit'
import { validate, updateProfileSchema } from '@/lib/validation'
import { env } from '@/lib/config/env'

function getServiceClient() {
  return createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_KEY || env.SUPABASE_ANON_KEY, {
    auth: { autoRefreshToken: false, persistSession: false },
  })
}

export async function GET(request: NextRequest) {
      let userId: string | undefined

  try {
    const rateLimitResult = await rateLimit(request, 'api')
    if (!rateLimitResult.allowed) {
      return NextResponse.json({ success: false, error: 'Too many requests' }, { status: 429, headers: getRateLimitHeaders(rateLimitResult) })
    }

    const authResult = await validateAuth(request)
    if (!authResult.success) {
      return NextResponse.json({ success: false, error: authResult.error }, { status: authResult.status || 401 })
    }

    userId = authResult.context!.userId
    const supabase = getServiceClient()

    const { data: user, error: userError } = await supabase
      .from('user')
      .select('id, email, created_at, updated_at')
      .eq('id', userId)
      .single()

    if (userError) {
      return NextResponse.json({ success: false, error: 'User not found' }, { status: 404 })
    }

    const { data: profile } = await supabase.from('user_profile').select('*').eq('user_id', userId).single()
    const { data: settings } = await supabase.from('user_setting').select('*').eq('user_id', userId).single()
    const { data: subscription } = await supabase.from('user_subscription').select('plan_key, status').eq('user_id', userId).eq('status', 'active').single()

    const planType = subscription?.plan_key || 'free'

    return NextResponse.json({
      success: true,
      data: {
        id: user.id,
        email: user.email,
        username: profile?.username,
        display_name: profile?.display_name,
        fullName: profile?.display_name,
        bio: profile?.bio,
        avatarUrl: profile?.avatar_url,
        avatar_url: profile?.avatar_url,
        avatar_config: profile?.avatar_config,
        timezone: profile?.timezone,
        social_links: profile?.social_links || {},
        privacy_level: profile?.privacy_level || 'public',
        show_on_leaderboard: profile?.show_on_leaderboard ?? true,
        plan: planType,
        createdAt: user.created_at,
        created_at: user.created_at,
        updatedAt: profile?.updated_at || user.updated_at,
      },
    }, { headers: getRateLimitHeaders(rateLimitResult) })
  } catch (error: any) {
    console.error('Get profile error:', error)
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 })
  }
}

export async function PUT(request: NextRequest) {
      let userId: string | undefined

  try {
    const rateLimitResult = await rateLimit(request, 'api')
    if (!rateLimitResult.allowed) {
      return NextResponse.json({ success: false, error: 'Too many requests' }, { status: 429, headers: getRateLimitHeaders(rateLimitResult) })
    }

    const authResult = await validateAuth(request)
    if (!authResult.success) {
      return NextResponse.json({ success: false, error: authResult.error }, { status: authResult.status || 401 })
    }

    userId = authResult.context!.userId
    const body = await request.json()

    const validation = validate(updateProfileSchema, body)
    if (!validation.success) {
      return NextResponse.json({ success: false, error: validation.errors.join(', ') }, { status: 400 })
    }

    const updates = validation.data
    const supabase = getServiceClient()

    const profileUpdateData: Record<string, unknown> = { updated_at: new Date().toISOString() }
    
    if (updates.display_name !== undefined) profileUpdateData.display_name = updates.display_name
    if (updates.full_name !== undefined) profileUpdateData.display_name = updates.full_name
    if (updates.bio !== undefined) profileUpdateData.bio = updates.bio
    if (updates.avatar_url !== undefined) profileUpdateData.avatar_url = updates.avatar_url
    if (updates.avatar_config !== undefined) profileUpdateData.avatar_config = updates.avatar_config
    if (updates.timezone !== undefined) profileUpdateData.timezone = updates.timezone
    if (updates.social_links !== undefined) profileUpdateData.social_links = updates.social_links

    if (updates.username !== undefined && updates.username !== null && updates.username !== '') {
      const { data: currentProfile } = await supabase.from('user_profile').select('username').eq('user_id', userId).single()
      if (currentProfile?.username !== updates.username) {
        const { data: existingUser } = await supabase.from('user_profile').select('user_id').eq('username', updates.username).neq('user_id', userId).single()
        if (existingUser) {
          return NextResponse.json({ success: false, error: 'Username is already taken' }, { status: 400 })
        }
      }
      profileUpdateData.username = updates.username
    }

    const { data: profile, error } = await supabase
      .from('user_profile')
      .upsert({ user_id: userId, ...profileUpdateData }, { onConflict: 'user_id' })
      .select()
      .single()

    if (error) {
      console.error('Profile update error:', error)
      if (error.code === '23505' || error.message?.includes('unique')) {
        return NextResponse.json({ success: false, error: 'Username is already taken' }, { status: 400 })
      }
      return NextResponse.json({ success: false, error: 'Failed to update profile' }, { status: 500 })
    }

    const { data: user } = await supabase.from('user').select('email').eq('id', userId).single()

    return NextResponse.json({
      success: true,
      data: {
        id: userId,
        email: user?.email,
        username: profile.username,
        display_name: profile.display_name,
        fullName: profile.display_name,
        bio: profile.bio,
        avatarUrl: profile.avatar_url,
        avatar_url: profile.avatar_url,
        avatar_config: profile.avatar_config,
        timezone: profile.timezone,
        social_links: profile.social_links || {},
        privacy_level: profile.privacy_level || 'public',
        show_on_leaderboard: profile.show_on_leaderboard ?? true,
        updatedAt: profile.updated_at,
      },
    }, { headers: getRateLimitHeaders(rateLimitResult) })
  } catch (error: any) {
    console.error('Update profile error:', error)
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 })
  }
}

