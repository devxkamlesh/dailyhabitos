/**
 * Free Focus Session Rewards API
 * POST /api/focus/free-rewards - Award XP and coins for free focus sessions (no habit attached)
 * 
 * Coin rewards based on duration:
 * - 30 min: 1 coin
 * - 45 min: 1 coin
 * - 60 min: 2 coins
 * - 120 min: 3 coins
 * 
 * XP: 0.5 per minute (calculated on frontend)
 */

export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { validateAuth } from '@/lib/middleware/auth'
import { rateLimit } from '@/lib/middleware/rate-limit'
import { logger, generateRequestId } from '@/lib/middleware/logging'
import { createClient } from '@supabase/supabase-js'
import { env } from '@/lib/config/env'

const freeRewardsSchema = z.object({
  duration_minutes: z.number().min(1).max(180),
  xp: z.number().min(0).max(100),
  coins: z.number().min(0).max(5),
})

function getServiceClient() {
  return createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_KEY || env.SUPABASE_ANON_KEY, {
    auth: { autoRefreshToken: false, persistSession: false },
  })
}

export async function POST(req: NextRequest) {
  const requestId = generateRequestId()
  logger.request(req, requestId)

  try {
    // Auth check
    const authResult = await validateAuth(req)
    if (!authResult.success || !authResult.context) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })
    }

    // Rate limit
    const rateLimitResult = await rateLimit(req, 'api')
    if (!rateLimitResult.allowed) {
      return NextResponse.json({ success: false, error: 'Rate limit exceeded' }, { status: 429 })
    }

    // Validate body
    const body = await req.json()
    const validation = freeRewardsSchema.safeParse(body)
    if (!validation.success) {
      return NextResponse.json(
        { success: false, error: 'Invalid request body', details: validation.error.errors },
        { status: 400 }
      )
    }

    const { duration_minutes, xp, coins } = validation.data
    const userId = authResult.context.userId
    const supabase = getServiceClient()

    // Validate coin amount matches duration
    let expectedCoins = 1
    if (duration_minutes >= 120) expectedCoins = 3
    else if (duration_minutes >= 60) expectedCoins = 2
    
    // Allow the request but cap coins to expected amount
    const actualCoins = Math.min(coins, expectedCoins)
    const actualXp = Math.min(xp, Math.floor(duration_minutes / 2) + 5) // Cap XP to reasonable amount

    // Award XP using add_reward RPC with fallback
    if (actualXp > 0) {
      const { error: xpError } = await supabase.rpc('add_reward', {
        p_user_id: userId,
        p_currency: 'xp',
        p_amount: actualXp,
        p_source_type: 'free_focus_session',
        p_source_id: null,
        p_description: `Free focus session: ${duration_minutes} minutes`,
      })

      if (xpError) {
        console.error('Error awarding XP via RPC:', xpError)
        // Fallback: Update reward_balance directly
        const { data: currentBalance } = await supabase
          .from('reward_balance')
          .select('xp, total_xp')
          .eq('user_id', userId)
          .single()

        if (currentBalance) {
          await supabase
            .from('reward_balance')
            .update({
              xp: (currentBalance.xp || 0) + actualXp,
              total_xp: (currentBalance.total_xp || 0) + actualXp,
              updated_at: new Date().toISOString(),
            })
            .eq('user_id', userId)
        }
      }
    }

    // Award coins using add_reward RPC with fallback
    if (actualCoins > 0) {
      const { error: coinsError } = await supabase.rpc('add_reward', {
        p_user_id: userId,
        p_currency: 'coins',
        p_amount: actualCoins,
        p_source_type: 'free_focus_session',
        p_source_id: null,
        p_description: `Free focus session reward: ${duration_minutes} minutes`,
      })

      if (coinsError) {
        console.error('Error awarding coins via RPC:', coinsError)
        // Fallback: Update reward_balance directly
        const { data: currentBalance } = await supabase
          .from('reward_balance')
          .select('coins')
          .eq('user_id', userId)
          .single()

        if (currentBalance) {
          await supabase
            .from('reward_balance')
            .update({
              coins: (currentBalance.coins || 0) + actualCoins,
              updated_at: new Date().toISOString(),
            })
            .eq('user_id', userId)
        }
      }
    }

    return NextResponse.json({
      success: true,
      data: {
        xp_awarded: actualXp,
        coins_awarded: actualCoins,
      },
    })
  } catch (error) {
    logger.error(`[${requestId}] Free rewards POST error`, error)
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 })
  }
}
