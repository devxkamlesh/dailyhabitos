import { Suspense } from 'react'
import { cookies } from 'next/headers'
import { createServerClient } from '@supabase/ssr'
import { createClient as createSupabaseClient } from '@supabase/supabase-js'
import { LeaderboardPageClient } from '@/components/features/leaderboard'
import { LoadingSpinner } from '@/components/shared/LoadingSpinner'

// XP calculation constants (must match progress page)
const XP_BASE = 500
const XP_MULTIPLIER = 0.1

// Calculate level from total XP (same formula as progress page)
function calculateLevel(totalXp: number): number {
  let level = 1
  let xpRemaining = totalXp
  
  while (level < 100) {
    const xpForThisLevel = Math.floor(XP_BASE * level * (1 + level * XP_MULTIPLIER))
    if (xpRemaining < xpForThisLevel) break
    xpRemaining -= xpForThisLevel
    level++
  }
  
  return level
}

// Server-side data fetching with parallel calls
async function getLeaderboardData() {
  const cookieStore = await cookies()
  
  // User auth client (with RLS)
  const authClient = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() { return cookieStore.getAll() },
        setAll() {},
      },
    }
  )

  const { data: { user } } = await authClient.auth.getUser()
  if (!user) return null

  // Service client for cross-user queries (bypasses RLS)
  const supabase = createSupabaseClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } }
  )

  // V2: Fetch leaderboard data - top 50 users by XP
  const { data: rewardData, error: rewardError } = await supabase
    .from('reward_balance')
    .select('user_id, xp, total_xp, level')
    .order('total_xp', { ascending: false })
    .limit(50)

  if (rewardError) {
    console.error('Leaderboard reward_balance error:', rewardError)
  }

  const userIds = (rewardData || []).map((e: any) => e.user_id)

  // Get user profiles separately (include username)
  const { data: profileData } = userIds.length > 0 
    ? await supabase
        .from('user_profile')
        .select('user_id, username, display_name, avatar_url, show_on_leaderboard')
        .in('user_id', userIds)
    : { data: [] }

  const profileMap = new Map((profileData || []).map((p: any) => [p.user_id, p]))

  // Get current user's rank
  let userRank = 0
  const { count: usersAbove } = await supabase
    .from('reward_balance')
    .select('*', { count: 'exact', head: true })
    .gt('total_xp', (rewardData || []).find((e: any) => e.user_id === user.id)?.total_xp || 0)
  userRank = (usersAbove || 0) + 1

  // V2: Get streak data and subscription data separately
  const [streakResult, subscriptionResult] = userIds.length > 0 
    ? await Promise.all([
        supabase
          .from('habit_streak')
          .select('user_id, current_streak')
          .in('user_id', userIds),
        supabase
          .from('user_subscription')
          .select('user_id, plan_key')
          .in('user_id', userIds)
          .eq('status', 'active'),
      ])
    : [{ data: [] }, { data: [] }]

  const streakMap = new Map<string, number>()
  ;(streakResult.data || []).forEach((s: any) => {
    const current = streakMap.get(s.user_id) || 0
    streakMap.set(s.user_id, Math.max(current, s.current_streak))
  })
  const planMap = new Map((subscriptionResult.data || []).map((s: any) => [s.user_id, s.plan_key]))

  const leaderboard = (rewardData || [])
    .filter((entry: any) => {
      const profile = profileMap.get(entry.user_id)
      return profile?.show_on_leaderboard !== false
    })
    .map((entry: any, index: number) => {
      const profile = profileMap.get(entry.user_id)
      const totalXp = entry.total_xp || entry.xp || 0
      return {
        user_id: entry.user_id,
        username: profile?.username || profile?.display_name?.toLowerCase().replace(/[^a-z0-9]/g, '') || entry.user_id,
        display_name: profile?.display_name || 'Anonymous',
        avatar_url: profile?.avatar_url,
        total_xp: totalXp,
        level: calculateLevel(totalXp), // Calculate level consistently with progress page
        current_streak: streakMap.get(entry.user_id) || 0,
        rank: index + 1,
        plan: planMap.get(entry.user_id) || 'free',
      }
    })

  return {
    leaderboard,
    userRank,
    userId: user.id,
  }
}

export default async function LeaderboardPage() {
  const data = await getLeaderboardData()

  if (!data) {
    return (
      <div className="flex h-64 items-center justify-center">
        <p className="text-foreground-muted">Please log in to view the leaderboard</p>
      </div>
    )
  }

  return (
    <Suspense fallback={<div className="flex h-64 items-center justify-center"><LoadingSpinner /></div>}>
      <LeaderboardPageClient 
        initialLeaderboard={data.leaderboard} 
        initialUserRank={data.userRank}
        userId={data.userId}
      />
    </Suspense>
  )
}
