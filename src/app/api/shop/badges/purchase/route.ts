/**
 * Badge Purchase API Route
 * POST /api/shop/badges/purchase - Purchase a badge with coins
 */

export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from 'next/server'
import { validateAuth } from '@/lib/middleware/auth'
import { rateLimit, getRateLimitHeaders } from '@/lib/middleware/rate-limit'
import { createClient } from '@supabase/supabase-js'
import { env } from '@/lib/config/env'
import { z } from 'zod'

const purchaseBadgeSchema = z.object({
  badgeId: z.string().uuid('Invalid badge ID'),
})

function getServiceClient() {
  return createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_KEY || env.SUPABASE_ANON_KEY, {
    auth: { autoRefreshToken: false, persistSession: false },
  })
}

export async function POST(request: NextRequest) {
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
    const validation = purchaseBadgeSchema.safeParse(body)

    if (!validation.success) {
      return NextResponse.json(
        { success: false, error: validation.error.errors[0].message },
        { status: 400 }
      )
    }

    const { badgeId } = validation.data
    const supabase = getServiceClient()

    // Start transaction-like operations
    // 1. Get badge details and check if purchasable (V2: achievement_definition table)
    const { data: badge, error: badgeError } = await supabase
      .from('achievement_definition')
      .select('key, name, coin_price, is_purchasable, xp_reward, coin_reward')
      .eq('id', badgeId)
      .single()

    if (badgeError || !badge) {
      return NextResponse.json(
        { success: false, error: 'Badge not found' },
        { status: 404 }
      )
    }

    if (!badge.is_purchasable) {
      return NextResponse.json(
        { success: false, error: 'This badge cannot be purchased' },
        { status: 400 }
      )
    }

    // 2. Check if user already owns the badge (V2: user_achievement table)
    const { data: existingBadge } = await supabase
      .from('user_achievement')
      .select('id')
      .eq('user_id', userId)
      .eq('achievement_key', badge.key)
      .single()

    if (existingBadge) {
      return NextResponse.json(
        { success: false, error: 'You already own this badge' },
        { status: 400 }
      )
    }

    // 3. Get user's current coins (V2: reward_balance table)
    const { data: userRewards, error: rewardsError } = await supabase
      .from('reward_balance')
      .select('coins')
      .eq('user_id', userId)
      .single()

    if (rewardsError || !userRewards) {
      return NextResponse.json(
        { success: false, error: 'User rewards not found' },
        { status: 404 }
      )
    }

    const currentCoins = userRewards.coins || 0
    const badgePrice = badge.coin_price || 0

    if (currentCoins < badgePrice) {
      return NextResponse.json(
        { success: false, error: 'Insufficient coins' },
        { status: 400 }
      )
    }

    // 4. Deduct coins from user (V2: reward_balance table)
    const { error: deductError } = await supabase
      .from('reward_balance')
      .update({ 
        coins: currentCoins - badgePrice,
        updated_at: new Date().toISOString()
      })
      .eq('user_id', userId)

    if (deductError) {
      console.error('Error deducting coins:', deductError)
      return NextResponse.json(
        { success: false, error: 'Failed to process payment' },
        { status: 500 }
      )
    }

    // 5. Award the badge to user (V2: user_achievement table)
    const { error: awardError } = await supabase
      .from('user_achievement')
      .insert({
        user_id: userId,
        achievement_key: badge.key,
      })

    if (awardError) {
      console.error('Error awarding badge:', awardError)
      
      // Rollback: Add coins back (V2: reward_balance table)
      await supabase
        .from('reward_balance')
        .update({ 
          coins: currentCoins,
          updated_at: new Date().toISOString()
        })
        .eq('user_id', userId)

      return NextResponse.json(
        { success: false, error: 'Failed to award badge' },
        { status: 500 }
      )
    }

    // 6. Award badge rewards (XP and coins from the badge itself) (V2: reward_balance table)
    if (badge.xp_reward > 0 || badge.coin_reward > 0) {
      // Get current values first
      const { data: currentRewards } = await supabase
        .from('reward_balance')
        .select('total_xp, coins')
        .eq('user_id', userId)
        .single()
      
      if (currentRewards) {
        await supabase
          .from('reward_balance')
          .update({
            total_xp: (currentRewards.total_xp || 0) + (badge.xp_reward || 0),
            coins: (currentRewards.coins || 0) + (badge.coin_reward || 0),
            updated_at: new Date().toISOString(),
          })
          .eq('user_id', userId)
      }
    }

    console.log(`Badge purchased: ${badge.name} by user ${userId} for ${badgePrice} coins`)

    return NextResponse.json(
      {
        success: true,
        data: {
          badge: {
            id: badgeId,
            name: badge.name,
            price: badgePrice,
            xp_reward: badge.xp_reward,
            coin_reward: badge.coin_reward,
          },
          newCoinBalance: currentCoins - badgePrice + (badge.coin_reward || 0),
        },
      },
      { headers: getRateLimitHeaders(rateLimitResult) }
    )
  } catch (error) {
    console.error('Badge purchase error:', error)
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 })
  }
}