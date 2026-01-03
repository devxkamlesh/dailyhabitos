/**
 * User Badges API Route
 * GET /api/user/badges - Get current user's earned badges
 */

export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from 'next/server'
import { validateAuth } from '@/lib/middleware/auth'
import { rateLimit, getRateLimitHeaders } from '@/lib/middleware/rate-limit'
import { createClient } from '@supabase/supabase-js'
import { env } from '@/lib/config/env'

function getServiceClient() {
  return createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_KEY || env.SUPABASE_ANON_KEY, {
    auth: { autoRefreshToken: false, persistSession: false },
  })
}

export async function GET(request: NextRequest) {
  try {
    // Rate limiting
    const rateLimitResult = await rateLimit(request, 'api')
    if (!rateLimitResult.allowed) {
      return NextResponse.json(
        { success: false, error: 'Too many requests' },
        { status: 429, headers: getRateLimitHeaders(rateLimitResult) }
      )
    }

    // Authentication
    const authResult = await validateAuth(request)
    if (!authResult.success || !authResult.context) {
      return NextResponse.json(
        { success: false, error: authResult.error },
        { status: authResult.status || 401 }
      )
    }

    const { userId } = authResult.context
    const supabase = getServiceClient()

    // Get user's earned badges with badge details
    const { data: userBadges, error } = await supabase
      .from('user_achievement')
      .select(`
        id,
        user_id,
        achievement_key,
        earned_at,
        badge:achievement_definition!user_achievement_achievement_key_fkey (
          id,
          key,
          name,
          description,
          icon,
          category,
          xp_reward,
          coin_reward,
          sort_order
        )
      `)
      .eq('user_id', userId)
      .order('earned_at', { ascending: false })

    if (error) {
      console.error('Error fetching user badges:', error)
      // Try alternative query without foreign key hint
      const { data: altBadges, error: altError } = await supabase
        .from('user_achievement')
        .select('*')
        .eq('user_id', userId)
        .order('earned_at', { ascending: false })

      if (altError) {
        return NextResponse.json({ success: true, data: [] })
      }

      // Get badge definitions separately
      const badgeKeys = altBadges?.map(b => b.achievement_key) || []
      const { data: badges } = await supabase
        .from('achievement_definition')
        .select('*')
        .in('key', badgeKeys)

      const badgeMap = new Map(badges?.map(b => [b.key, b]) || [])

      const mappedBadges = (altBadges || []).map(ub => ({
        id: ub.id,
        user_id: ub.user_id,
        badge_id: ub.achievement_key,
        is_featured: false,
        display_order: 0,
        earned_at: ub.earned_at,
        badge: badgeMap.get(ub.achievement_key) || {
          id: ub.achievement_key,
          name: ub.achievement_key,
          description: '',
          icon: '🏆',
          category: 'special',
          rarity: 'common',
          xp_reward: 0,
          coin_reward: 0,
        },
      }))

      return NextResponse.json(
        { success: true, data: mappedBadges },
        { headers: getRateLimitHeaders(rateLimitResult) }
      )
    }

    // Map to expected format
    const mappedBadges = (userBadges || []).map(ub => ({
      id: ub.id,
      user_id: ub.user_id,
      badge_id: ub.achievement_key,
      is_featured: false,
      display_order: 0,
      earned_at: ub.earned_at,
      badge: ub.badge ? {
        ...ub.badge,
        rarity: 'common', // Default rarity
      } : {
        id: ub.achievement_key,
        name: ub.achievement_key,
        description: '',
        icon: '🏆',
        category: 'special',
        rarity: 'common',
        xp_reward: 0,
        coin_reward: 0,
      },
    }))

    return NextResponse.json(
      { success: true, data: mappedBadges },
      { headers: getRateLimitHeaders(rateLimitResult) }
    )
  } catch (error) {
    console.error('User badges GET error:', error)
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 })
  }
}
