import { NextRequest, NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase/server'

export const dynamic = 'force-dynamic'

function verifyCronSecret(request: NextRequest): boolean {
  const authHeader = request.headers.get('authorization')
  const cronSecret = process.env.CRON_SECRET
  if (!cronSecret) { console.error('CRON_SECRET not configured'); return false }
  if (!authHeader) return false
  return authHeader.replace('Bearer ', '') === cronSecret
}

export async function POST(request: NextRequest) {
  if (!verifyCronSecret(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const serviceClient = createServiceClient()
    const today = new Date().toISOString().split('T')[0]

    // Find users who were active today (had heartbeats)
    const { data: activeUsers } = await serviceClient
      .from('api_logs')
      .select('user_id')
      .eq('method', 'HEARTBEAT')
      .gte('created_at', `${today}T00:00:00`)
      .not('user_id', 'is', null)

    if (!activeUsers || activeUsers.length === 0) {
      return NextResponse.json({ success: true, message: 'No active users today', awarded: 0 })
    }

    // Get unique user IDs
    const uniqueUserIds = [...new Set(activeUsers.map(u => u.user_id))]
    
    // Award daily login bonus (10 coins)
    const DAILY_BONUS = 10
    let awardedCount = 0

    for (const userId of uniqueUserIds) {
      // Check if already awarded today
      const { data: existing } = await serviceClient
        .from('user_reward_transaction')
        .select('id')
        .eq('user_id', userId)
        .eq('source_type', 'daily_login')
        .gte('created_at', `${today}T00:00:00`)
        .single()

      if (existing) continue // Already awarded

      // Get current balance
      const { data: rewards } = await serviceClient
        .from('user_reward')
        .select('coins')
        .eq('user_id', userId)
        .single()

      const currentCoins = rewards?.coins || 0
      const newBalance = currentCoins + DAILY_BONUS

      // Update balance
      await serviceClient
        .from('user_reward')
        .upsert({
          user_id: userId,
          coins: newBalance,
        }, { onConflict: 'user_id' })

      // Log transaction
      await serviceClient
        .from('user_reward_transaction')
        .insert({
          user_id: userId,
          currency: 'coins',
          amount: DAILY_BONUS,
          balance_after: newBalance,
          source_type: 'daily_login',
          description: 'Daily login bonus',
        })

      awardedCount++
    }

    return NextResponse.json({ 
      success: true, 
      message: `Awarded daily bonus to ${awardedCount} users`,
      activeUsers: uniqueUserIds.length,
      awarded: awardedCount,
    })
  } catch (error) {
    console.error('Daily bonus cron error:', error)
    return NextResponse.json({ success: false, error: 'Failed to award daily bonus' }, { status: 500 })
  }
}
