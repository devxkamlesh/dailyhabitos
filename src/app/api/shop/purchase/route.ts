/**
 * Shop Purchase API Route
 * POST /api/shop/purchase - Purchase an item
 * 
 * IDEMPOTENCY: Supports idempotency_key header to prevent double purchases
 * on network retries. Same key within 24 hours returns cached response.
 */

export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from 'next/server'
import { validateAuth } from '@/lib/middleware/auth'
import { rateLimit, getRateLimitHeaders } from '@/lib/middleware/rate-limit'
import { shopService } from '@/lib/services/shop-service'
import { createClient } from '@supabase/supabase-js'
import { env } from '@/lib/config/env'
import { z } from 'zod'

const purchaseSchema = z.object({
  item_id: z.string().uuid(),
  quantity: z.number().int().min(1).max(10).optional().default(1),
  idempotency_key: z.string().max(64).optional(), // Client-provided idempotency key
})

function getServiceClient() {
  return createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_KEY || env.SUPABASE_ANON_KEY, {
    auth: { autoRefreshToken: false, persistSession: false },
  })
}

export async function POST(request: NextRequest) {
  try {
    // Rate limiting - use sensitive for purchases
    const rateLimitResult = await rateLimit(request, 'sensitive')
    if (!rateLimitResult.allowed) {
      return NextResponse.json(
        { success: false, error: 'Too many requests' },
        { status: 429, headers: getRateLimitHeaders(rateLimitResult) }
      )
    }

    // Authentication
    const authResult = await validateAuth(request)
    if (!authResult.success) {
      return NextResponse.json(
        { success: false, error: authResult.error },
        { status: authResult.status || 401 }
      )
    }

    const { userId } = authResult.context!

    // Parse and validate body
    const body = await request.json()
    
    // Also check header for idempotency key
    const headerKey = request.headers.get('x-idempotency-key')
    if (headerKey && !body.idempotency_key) {
      body.idempotency_key = headerKey
    }
    
    const validation = purchaseSchema.safeParse(body)

    if (!validation.success) {
      return NextResponse.json(
        { success: false, error: 'Invalid request', details: validation.error.errors },
        { status: 400 }
      )
    }

    const { item_id, quantity, idempotency_key } = validation.data
    const supabase = getServiceClient()

    // IDEMPOTENCY CHECK: If key provided, check for existing transaction
    if (idempotency_key) {
      const { data: existingTx } = await supabase
        .from('shop_transactions')
        .select('id, item_id, quantity, coins_spent, created_at')
        .eq('user_id', userId)
        .eq('idempotency_key', idempotency_key)
        .single()

      if (existingTx) {
        // Return cached response (idempotent)
        // V2: Use reward_balance instead of user_rewards
        const { data: userRewards } = await supabase
          .from('reward_balance')
          .select('coins')
          .eq('user_id', userId)
          .single()

        return NextResponse.json({
          success: true,
          data: {
            inventory_id: existingTx.id,
            coins_spent: existingTx.coins_spent,
            new_balance: userRewards?.coins || 0,
            idempotent: true, // Flag indicating this is a cached response
          },
        }, { headers: getRateLimitHeaders(rateLimitResult) })
      }
    }

    const result = await shopService.purchaseItem(userId, item_id, quantity, idempotency_key)

    if (!result.success) {
      return NextResponse.json({ success: false, error: result.error }, { status: 400 })
    }

    return NextResponse.json(
      { success: true, data: result.data },
      { headers: getRateLimitHeaders(rateLimitResult) }
    )
  } catch (error) {
    console.error('Shop purchase POST error:', error)
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 })
  }
}

