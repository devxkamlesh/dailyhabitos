/**
 * Update User Badges API Route (V2 Schema)
 * PUT /api/user/badges/update - Update badge display settings
 * 
 * V2: Uses user_achievement table with is_featured and display_order columns
 */

export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from 'next/server'
import { validateAuth } from '@/lib/middleware/auth'
import { rateLimit, getRateLimitHeaders } from '@/lib/middleware/rate-limit'
import { createClient } from '@supabase/supabase-js'
import { env } from '@/lib/config/env'
import { z } from 'zod'

const updateBadgesSchema = z.object({
  badges: z.array(z.object({
    achievement_key: z.string(),
    is_featured: z.boolean(),
    display_order: z.number().int(),
  })),
})

function getServiceClient() {
  return createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_KEY || env.SUPABASE_ANON_KEY, {
    auth: { autoRefreshToken: false, persistSession: false },
  })
}

export async function PUT(request: NextRequest) {
  try {
    const rateLimitResult = await rateLimit(request, 'api')
    if (!rateLimitResult.allowed) {
      return NextResponse.json(
        { success: false, error: 'Too many requests' },
        { status: 429, headers: getRateLimitHeaders(rateLimitResult) }
      )
    }

    const authResult = await validateAuth(request)
    if (!authResult.success || !authResult.context) {
      return NextResponse.json(
        { success: false, error: authResult.error },
        { status: authResult.status || 401 }
      )
    }

    const { userId } = authResult.context

    const body = await request.json()
    const validation = updateBadgesSchema.safeParse(body)

    if (!validation.success) {
      return NextResponse.json(
        { success: false, error: validation.error.errors[0].message },
        { status: 400 }
      )
    }

    const { badges } = validation.data
    const supabase = getServiceClient()

    // V2: Validate that user owns all badges being updated
    const achievementKeys = badges.map(b => b.achievement_key)
    const { data: userAchievements, error: checkError } = await supabase
      .from('user_achievement')
      .select('achievement_key')
      .eq('user_id', userId)
      .in('achievement_key', achievementKeys)

    if (checkError || !userAchievements || userAchievements.length !== achievementKeys.length) {
      return NextResponse.json(
        { success: false, error: 'Invalid achievement keys or achievements not owned' },
        { status: 400 }
      )
    }

    // Check featured badge limit (max 5)
    const featuredCount = badges.filter(b => b.is_featured).length
    if (featuredCount > 5) {
      return NextResponse.json(
        { success: false, error: 'Maximum 5 badges can be featured' },
        { status: 400 }
      )
    }

    // V2: Update each achievement
    const updatePromises = badges.map(badge => 
      supabase
        .from('user_achievement')
        .update({
          is_featured: badge.is_featured,
          display_order: badge.display_order,
        })
        .eq('user_id', userId)
        .eq('achievement_key', badge.achievement_key)
    )

    const results = await Promise.all(updatePromises)
    
    // Check if any updates failed
    const failedUpdates = results.filter(result => result.error)
    if (failedUpdates.length > 0) {
      console.error('Some badge updates failed:', failedUpdates)
      return NextResponse.json(
        { success: false, error: 'Some updates failed' },
        { status: 500 }
      )
    }

    console.log(`Updated ${badges.length} badges for user ${userId}`)

    return NextResponse.json(
      { success: true, message: 'Badges updated successfully' },
      { headers: getRateLimitHeaders(rateLimitResult) }
    )
  } catch (error) {
    console.error('Update badges error:', error)
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 })
  }
}
