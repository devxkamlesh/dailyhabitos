import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createClient as createSupabaseClient } from '@supabase/supabase-js'
import { env } from '@/lib/config/env'

export const dynamic = 'force-dynamic'

function getServiceClient() {
  return createSupabaseClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_KEY || env.SUPABASE_ANON_KEY, {
    auth: { autoRefreshToken: false, persistSession: false },
  })
}

export async function GET(request: NextRequest) {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })

    const serviceClient = getServiceClient()
    
    // Check if requester is admin
    const { data: requesterRole } = await serviceClient
      .from('user_admin_role')
      .select('role_key')
      .eq('user_id', user.id)
      .single()
    
    if (!requesterRole || !['super_admin', 'admin'].includes(requesterRole.role_key)) {
      return NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 })
    }

    // Parse query params
    const { searchParams } = new URL(request.url)
    const page = parseInt(searchParams.get('page') || '1')
    const pageSize = parseInt(searchParams.get('pageSize') || '20')
    const sortBy = searchParams.get('sortBy') || 'total_xp'
    const sortOrder = searchParams.get('sortOrder') || 'desc'
    const search = searchParams.get('search') || ''

    const offset = (page - 1) * pageSize

    // Get reward balances
    let query = serviceClient
      .from('reward_balance')
      .select('*', { count: 'exact' })
      .order(sortBy, { ascending: sortOrder === 'asc' })
      .range(offset, offset + pageSize - 1)

    const { data: rewards, error, count } = await query

    if (error) throw error

    // Get user profiles for rewards
    const userIds = rewards?.map((r: { user_id: string }) => r.user_id) || []
    const { data: profiles } = await serviceClient
      .from('user_profile')
      .select('user_id, display_name, username')
      .in('user_id', userIds)

    const profileMap = new Map((profiles || []).map((p: { user_id: string; display_name: string; username: string }) => [p.user_id, p]))

    // Enrich rewards with profile data
    let enrichedRewards = rewards?.map((reward: { user_id: string; id: string; xp: number; total_xp: number; level: number; coins: number; gems: number; current_streak: number; longest_streak: number; updated_at: string }) => {
      const profile = profileMap.get(reward.user_id) as { display_name: string; username: string } | undefined
      return {
        ...reward,
        display_name: profile?.display_name || 'Unknown',
        username: profile?.username || reward.user_id.slice(0, 8),
      }
    }) || []

    // Filter by search
    if (search) {
      enrichedRewards = enrichedRewards.filter((r: { display_name: string; username: string }) =>
        r.display_name.toLowerCase().includes(search.toLowerCase()) ||
        r.username.toLowerCase().includes(search.toLowerCase())
      )
    }

    // Get aggregate stats
    const { data: statsData } = await serviceClient
      .from('reward_balance')
      .select('total_xp, coins, gems, level')

    const stats = {
      totalUsers: count || 0,
      totalXP: statsData?.reduce((sum: number, r: { total_xp: number }) => sum + (r.total_xp || 0), 0) || 0,
      totalCoins: statsData?.reduce((sum: number, r: { coins: number }) => sum + (r.coins || 0), 0) || 0,
      totalGems: statsData?.reduce((sum: number, r: { gems: number }) => sum + (r.gems || 0), 0) || 0,
      avgLevel: Math.round((statsData?.reduce((sum: number, r: { level: number }) => sum + (r.level || 0), 0) || 0) / (statsData?.length || 1)),
    }

    return NextResponse.json({
      success: true,
      data: {
        rewards: enrichedRewards,
        totalPages: Math.ceil((count || 0) / pageSize),
        currentPage: page,
        stats,
      },
    })
  } catch (error) {
    console.error('Error fetching user rewards:', error)
    return NextResponse.json({ success: false, error: 'Failed to fetch user rewards' }, { status: 500 })
  }
}

// Update user rewards
export async function PUT(request: NextRequest) {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })

    const serviceClient = getServiceClient()
    
    // Check if requester is admin
    const { data: requesterRole } = await serviceClient
      .from('user_admin_role')
      .select('role_key')
      .eq('user_id', user.id)
      .single()
    
    if (!requesterRole || !['super_admin', 'admin'].includes(requesterRole.role_key)) {
      return NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 })
    }

    const body = await request.json()
    const { user_id, coins, gems, xp, add_coins, add_gems, add_xp, reason } = body

    if (!user_id) {
      return NextResponse.json({ success: false, error: 'User ID is required' }, { status: 400 })
    }

    // Get current balance
    const { data: currentBalance } = await serviceClient
      .from('reward_balance')
      .select('*')
      .eq('user_id', user_id)
      .single()

    if (!currentBalance) {
      return NextResponse.json({ success: false, error: 'User reward balance not found' }, { status: 404 })
    }

    // Build update object
    const updates: Record<string, unknown> = { updated_at: new Date().toISOString() }
    const transactions: { user_id: string; currency: string; amount: number; balance_after: number; source_type: string; description: string }[] = []

    // Set absolute values
    if (typeof coins === 'number') {
      updates.coins = coins
      transactions.push({
        user_id,
        currency: 'coins',
        amount: coins - currentBalance.coins,
        balance_after: coins,
        source_type: 'admin_adjustment',
        description: reason || `Admin set coins to ${coins}`,
      })
    }
    if (typeof gems === 'number') {
      updates.gems = gems
      transactions.push({
        user_id,
        currency: 'gems',
        amount: gems - currentBalance.gems,
        balance_after: gems,
        source_type: 'admin_adjustment',
        description: reason || `Admin set gems to ${gems}`,
      })
    }
    if (typeof xp === 'number') {
      updates.xp = xp
      updates.total_xp = xp
      transactions.push({
        user_id,
        currency: 'xp',
        amount: xp - currentBalance.xp,
        balance_after: xp,
        source_type: 'admin_adjustment',
        description: reason || `Admin set XP to ${xp}`,
      })
    }

    // Add to existing values
    if (typeof add_coins === 'number') {
      const newCoins = Math.max(0, currentBalance.coins + add_coins)
      updates.coins = newCoins
      transactions.push({
        user_id,
        currency: 'coins',
        amount: add_coins,
        balance_after: newCoins,
        source_type: 'admin_adjustment',
        description: reason || `Admin ${add_coins >= 0 ? 'added' : 'removed'} ${Math.abs(add_coins)} coins`,
      })
    }
    if (typeof add_gems === 'number') {
      const newGems = Math.max(0, currentBalance.gems + add_gems)
      updates.gems = newGems
      transactions.push({
        user_id,
        currency: 'gems',
        amount: add_gems,
        balance_after: newGems,
        source_type: 'admin_adjustment',
        description: reason || `Admin ${add_gems >= 0 ? 'added' : 'removed'} ${Math.abs(add_gems)} gems`,
      })
    }
    if (typeof add_xp === 'number') {
      const newXp = Math.max(0, currentBalance.xp + add_xp)
      const newTotalXp = Math.max(0, currentBalance.total_xp + add_xp)
      updates.xp = newXp
      updates.total_xp = newTotalXp
      transactions.push({
        user_id,
        currency: 'xp',
        amount: add_xp,
        balance_after: newXp,
        source_type: 'admin_adjustment',
        description: reason || `Admin ${add_xp >= 0 ? 'added' : 'removed'} ${Math.abs(add_xp)} XP`,
      })
    }

    // Update balance
    const { data: updated, error } = await serviceClient
      .from('reward_balance')
      .update(updates)
      .eq('user_id', user_id)
      .select()
      .single()

    if (error) throw error

    // Log transactions
    if (transactions.length > 0) {
      await serviceClient.from('reward_transaction').insert(transactions)
    }

    return NextResponse.json({ success: true, data: updated })
  } catch (error) {
    console.error('Error updating user rewards:', error)
    return NextResponse.json({ success: false, error: 'Failed to update user rewards' }, { status: 500 })
  }
}
