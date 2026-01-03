import { NextRequest, NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase/server'
import { validateCronRequest } from '@/lib/middleware/cron-auth'

export const dynamic = 'force-dynamic'

export async function POST(request: NextRequest) {
  // SECURITY: Use centralized cron authentication
  const authResult = validateCronRequest(request, {
    requireIPWhitelist: process.env.NODE_ENV === 'production',
  })
  
  if (!authResult.success) {
    return NextResponse.json({ error: authResult.error || 'Unauthorized' }, { status: 401 })
  }

  try {
    const serviceClient = createServiceClient()
    
    // Calculate date range for last week
    const now = new Date()
    const weekAgo = new Date(now)
    weekAgo.setDate(weekAgo.getDate() - 7)

    // Get weekly completions count per user
    const { data: completions } = await serviceClient
      .from('habit_completion')
      .select('user_id')
      .gte('completed_at', weekAgo.toISOString())
      .lt('completed_at', now.toISOString())

    // Count completions per user
    const userCompletions = new Map<string, number>()
    for (const c of completions || []) {
      userCompletions.set(c.user_id, (userCompletions.get(c.user_id) || 0) + 1)
    }

    // Get top 10 users for leaderboard
    const leaderboard = [...userCompletions.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10)
      .map(([userId, count], rank) => ({ userId, count, rank: rank + 1 }))

    // Store weekly stats (you might want a dedicated table for this)
    // For now, we'll just return the calculated stats

    // Calculate overall stats
    const totalCompletions = completions?.length || 0
    const activeUsers = userCompletions.size
    const avgCompletionsPerUser = activeUsers > 0 ? Math.round(totalCompletions / activeUsers) : 0

    return NextResponse.json({ 
      success: true, 
      weekStart: weekAgo.toISOString(),
      weekEnd: now.toISOString(),
      stats: {
        totalCompletions,
        activeUsers,
        avgCompletionsPerUser,
      },
      leaderboard,
    })
  } catch (error) {
    console.error('Weekly stats cron error:', error)
    return NextResponse.json({ success: false, error: 'Failed to calculate weekly stats' }, { status: 500 })
  }
}
