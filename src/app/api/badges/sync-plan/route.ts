/**
 * Sync Plan Badges API Route
 * POST /api/badges/sync-plan - Award/remove plan badges based on subscription status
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

export async function POST(request: NextRequest) {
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

    // Get user's current subscription (only active ones)
    const { data: subscription } = await supabase
      .from('user_subscription')
      .select('plan_key, status, expires_at')
      .eq('user_id', userId)
      .single()

    // Check if subscription is active and not expired
    const isActive = subscription?.status === 'active'
    const isExpired = subscription?.expires_at && new Date(subscription.expires_at) < new Date()
    const hasValidPlan = isActive && !isExpired && subscription?.plan_key !== 'free'

    const currentPlan = hasValidPlan ? subscription.plan_key : 'free'

    // Plan badge keys
    const PLAN_BADGES = {
      pro: 'pro_member',
      premium: 'premium_member',
    }

    // Get user's current plan badges
    const { data: userPlanBadges } = await supabase
      .from('user_achievement')
      .select('id, achievement_key')
      .eq('user_id', userId)
      .in('achievement_key', Object.values(PLAN_BADGES))

    const earnedBadgeKeys = new Set(userPlanBadges?.map(b => b.achievement_key) || [])

    let badgeAwarded = null
    let badgeRemoved = null

    // Handle badge removal for downgraded/expired plans
    if (currentPlan === 'free') {
      // Remove all plan badges
      if (userPlanBadges && userPlanBadges.length > 0) {
        const badgeIds = userPlanBadges.map(b => b.id)
        await supabase
          .from('user_achievement')
          .delete()
          .in('id', badgeIds)
        
        badgeRemoved = userPlanBadges.map(b => b.achievement_key)
      }
      
      return NextResponse.json({
        success: true,
        data: { 
          message: currentPlan === 'free' ? 'No active paid plan' : 'Plan badges synced',
          currentPlan,
          badgeAwarded: null,
          badgeRemoved,
        },
      })
    }

    // Handle Pro plan
    if (currentPlan === 'pro') {
      // Remove premium badge if exists (downgrade from premium to pro)
      if (earnedBadgeKeys.has(PLAN_BADGES.premium)) {
        const premiumBadge = userPlanBadges?.find(b => b.achievement_key === PLAN_BADGES.premium)
        if (premiumBadge) {
          await supabase
            .from('user_achievement')
            .delete()
            .eq('id', premiumBadge.id)
          badgeRemoved = [PLAN_BADGES.premium]
        }
      }

      // Award pro badge if not exists
      if (!earnedBadgeKeys.has(PLAN_BADGES.pro)) {
        try {
          badgeAwarded = await awardPlanBadge(supabase, userId, 'pro')
        } catch (error) {
          console.error('Error awarding pro badge:', error)
          // Continue even if badge award fails
        }
      }
    }

    // Handle Premium plan
    if (currentPlan === 'premium') {
      // Award premium badge if not exists
      if (!earnedBadgeKeys.has(PLAN_BADGES.premium)) {
        try {
          badgeAwarded = await awardPlanBadge(supabase, userId, 'premium')
        } catch (error) {
          console.error('Error awarding premium badge:', error)
          // Continue even if badge award fails
        }
      }
      // Also award pro badge if not exists (premium includes pro)
      if (!earnedBadgeKeys.has(PLAN_BADGES.pro)) {
        try {
          await awardPlanBadge(supabase, userId, 'pro')
        } catch (error) {
          console.error('Error awarding pro badge:', error)
          // Continue even if badge award fails
        }
      }
    }

    return NextResponse.json(
      {
        success: true,
        data: {
          message: 'Plan badges synced',
          currentPlan,
          badgeAwarded,
          badgeRemoved,
        },
      },
      { headers: getRateLimitHeaders(rateLimitResult) }
    )
  } catch (error) {
    console.error('Sync plan badges error:', error)
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 })
  }
}

async function awardPlanBadge(supabase: ReturnType<typeof getServiceClient>, userId: string, plan: 'pro' | 'premium') {
  const badgeKey = plan === 'premium' ? 'premium_member' : 'pro_member'
  
  // Get or create badge definition
  let { data: badge } = await supabase
    .from('achievement_definition')
    .select('*')
    .eq('key', badgeKey)
    .single()

  if (!badge) {
    const badgeData = plan === 'premium' 
      ? { key: 'premium_member', name: 'Premium Member', description: 'Upgraded to Premium plan', icon: 'crown', category: 'special', rarity: 'epic', criteria: { type: 'plan', value: 'premium' }, xp_reward: 100, coin_reward: 50, sort_order: 52 }
      : { key: 'pro_member', name: 'Pro Member', description: 'Upgraded to Pro plan', icon: 'briefcase', category: 'special', rarity: 'rare', criteria: { type: 'plan', value: 'pro' }, xp_reward: 50, coin_reward: 25, sort_order: 51 }

    const { data: newBadge } = await supabase
      .from('achievement_definition')
      .insert(badgeData)
      .select()
      .single()
    
    badge = newBadge
  }

  // Award the badge (use upsert to avoid duplicate key error)
  const { error: awardError } = await supabase
    .from('user_achievement')
    .upsert(
      {
        user_id: userId,
        achievement_key: badgeKey,
      },
      {
        onConflict: 'user_id,achievement_key',
        ignoreDuplicates: true,
      }
    )

  if (awardError) {
    console.error('Error awarding badge:', awardError)
    // If it's a duplicate key error, it's not really an error - badge already exists
    if (awardError.code === '23505') {
      return null // Badge already exists, skip rewards
    }
    return null
  }

  // Award XP and coins
  const xpReward = badge?.xp_reward || (plan === 'premium' ? 100 : 50)
  const coinReward = badge?.coin_reward || (plan === 'premium' ? 50 : 25)

  const { data: currentBalance } = await supabase
    .from('reward_balance')
    .select('xp, total_xp, coins')
    .eq('user_id', userId)
    .single()

  if (currentBalance) {
    await supabase
      .from('reward_balance')
      .update({
        xp: (currentBalance.xp || 0) + xpReward,
        total_xp: (currentBalance.total_xp || 0) + xpReward,
        coins: (currentBalance.coins || 0) + coinReward,
        updated_at: new Date().toISOString(),
      })
      .eq('user_id', userId)

    // Log transactions
    await supabase.from('reward_transaction').insert([
      {
        user_id: userId,
        currency: 'xp',
        amount: xpReward,
        balance_after: (currentBalance.xp || 0) + xpReward,
        source_type: 'achievement',
        description: `Earned badge: ${badge?.name || badgeKey}`,
      },
      {
        user_id: userId,
        currency: 'coins',
        amount: coinReward,
        balance_after: (currentBalance.coins || 0) + coinReward,
        source_type: 'achievement',
        description: `Earned badge: ${badge?.name || badgeKey}`,
      },
    ])
  }

  // Create notification
  await supabase.from('notification').insert({
    user_id: userId,
    type: 'achievement',
    title: 'Badge Unlocked!',
    body: `You earned the '${badge?.name || badgeKey}' badge!`,
    data: { icon: badge?.icon || '🏆', action_url: '/achievements' },
  })

  return {
    key: badgeKey,
    name: badge?.name || badgeKey,
    icon: badge?.icon || '🏆',
    xp_reward: xpReward,
    coin_reward: coinReward,
  }
}
