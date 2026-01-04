/**
 * Add Coins API Route
 * POST /api/rewards/add-coins - Add coins to user (ADMIN ONLY)
 * 
 * SECURITY: This endpoint is restricted to admin users only.
 * Regular users cannot mint coins - coins are awarded through:
 * - Habit completion (via habit-service)
 * - Focus sessions (via focus-service)
 * - Badge rewards (via reward-service)
 * - Shop refunds (via admin)
 */

export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from 'next/server'
import { validateAuth } from '@/lib/middleware/auth'
import { rateLimit, getRateLimitHeaders } from '@/lib/middleware/rate-limit'
import { rewardService } from '@/lib/services/reward-service'
import { createClient } from '@supabase/supabase-js'
import { env } from '@/lib/config/env'
import { z } from 'zod'

const addCoinsSchema = z.object({
  amount: z.number().int().positive('Amount must be positive').max(10000, 'Max 10,000 coins per operation'),
  reason: z.string().min(1).max(200),
  targetUserId: z.string().uuid().optional(), // Admin can add to other users
})

function getServiceClient() {
  return createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_KEY || env.SUPABASE_ANON_KEY, {
    auth: { autoRefreshToken: false, persistSession: false },
  })
}

export async function POST(request: NextRequest) {
  try {
    // Rate limiting - use sensitive config for admin operations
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

    // ADMIN CHECK: Verify user is admin (V2 schema - role_key, expires_at)
    const supabase = getServiceClient()
    const { data: adminRole } = await supabase
      .from('user_admin_role')
      .select('role_key')
      .eq('user_id', userId)
      .or('expires_at.is.null,expires_at.gt.now()')
      .limit(1)
      .single()

    if (!adminRole) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized - Admin access required' },
        { status: 403 }
      )
    }

    const body = await request.json()
    const validation = addCoinsSchema.safeParse(body)

    if (!validation.success) {
      return NextResponse.json(
        { success: false, error: validation.error.errors[0].message },
        { status: 400 }
      )
    }

    const { amount, reason, targetUserId } = validation.data
    const targetUser = targetUserId || userId
    
    const result = await rewardService.addCoins(targetUser, amount, `[ADMIN] ${reason}`)

    if (!result.success) {
      return NextResponse.json({ success: false, error: result.error }, { status: 400 })
    }

    console.log(`[ADMIN] Coins added: ${amount} to user ${targetUser} by admin ${userId}. Reason: ${reason}`)

    return NextResponse.json(
      { success: true, data: result.data },
      { headers: getRateLimitHeaders(rateLimitResult) }
    )
  } catch (error) {
    console.error('Add coins error:', error)
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 })
  }
}

