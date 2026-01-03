/**
 * Shop API Route
 * GET /api/shop - Get all shop items
 */

export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from 'next/server'
import { validateAuth } from '@/lib/middleware/auth'
import { rateLimit, getRateLimitHeaders } from '@/lib/middleware/rate-limit'
import { shopService } from '@/lib/services/shop-service'
import type { ShopCategory } from '@/types/database'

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

    // Authentication (optional for browsing)
    const authResult = await validateAuth(request)

    // Get query params
    const { searchParams } = new URL(request.url)
    const category = searchParams.get('category') as ShopCategory | null
    const rarity = searchParams.get('rarity')
    const featured = searchParams.get('featured') === 'true'
    const limited = searchParams.get('limited') === 'true'

    const result = await shopService.getItems({
      category: category || undefined,
      rarity: rarity || undefined,
      featured: featured || undefined,
      limited: limited || undefined,
    })

    if (!result.success) {
      return NextResponse.json({ success: false, error: result.error }, { status: 500 })
    }

    // If authenticated, mark owned items and calculate canPurchase server-side
    let items = result.data || []
    let userCoins = 0
    
    if (authResult.success && authResult.context) {
      const [inventory, rewards] = await Promise.all([
        shopService.getInventory(authResult.context.userId),
        shopService.getUserRewards(authResult.context.userId),
      ])
      
      const ownedIds = new Set((inventory.data || []).map((i) => i.item_id))
      userCoins = rewards.data?.coins || 0
      
      // Server-side calculation of canPurchase - frontend should NOT calculate this
      items = items.map((item) => ({
        ...item,
        is_owned: ownedIds.has(item.id),
        can_purchase: !ownedIds.has(item.id) && userCoins >= item.price_coins,
      }))
    }

    return NextResponse.json(
      { success: true, data: items, userCoins },
      { headers: getRateLimitHeaders(rateLimitResult) }
    )
  } catch (error) {
    console.error('Shop GET error:', error)
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 })
  }
}

