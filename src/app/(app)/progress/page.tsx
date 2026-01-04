import { Suspense } from 'react'
import { cookies } from 'next/headers'
import { createServerClient } from '@supabase/ssr'
import { LoadingSpinner } from '@/components/shared/LoadingSpinner'
import { ProgressPageClient } from '@/components/features/progress'

// XP calculation constants (5x harder leveling)
const XP_BASE = 500
const XP_MULTIPLIER = 0.1

// Streak milestones config
const STREAK_MILESTONES = [7, 14, 21, 30, 60, 90, 180, 365]
const MILESTONE_REWARDS: Record<number, { xp: number; coins: number }> = {
  7: { xp: 50, coins: 25 },
  14: { xp: 100, coins: 50 },
  21: { xp: 150, coins: 75 },
  30: { xp: 250, coins: 100 },
  60: { xp: 500, coins: 200 },
  90: { xp: 750, coins: 300 },
  180: { xp: 1500, coins: 500 },
  365: { xp: 5000, coins: 1000 },
}

// Server-side data fetching
async function getProgressData() {
  const cookieStore = await cookies()

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll()
        },
        setAll() {},
      },
    }
  )

  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return null

  // V2: Fetch all data in parallel
  const [rewardsResult, streakResult, levelRewardsResult, levelClaimsResult, milestonesResult, badgesResult] = await Promise.all([
    // V2: User rewards from reward_balance
    supabase
      .from('reward_balance')
      .select('xp, total_xp, level, coins, gems')
      .eq('user_id', user.id)
      .single(),
    // V2: Streak from habit_streak (get all, then find max)
    supabase
      .from('habit_streak')
      .select('current_streak, longest_streak')
      .eq('user_id', user.id),
    // Level rewards
    supabase
      .from('level_rewards')
      .select('*')
      .order('level', { ascending: true }),
    // User's claimed level rewards
    supabase
      .from('user_level_claims')
      .select('level')
      .eq('user_id', user.id),
    // Streak milestones claimed
    supabase
      .from('streak_milestones')
      .select('milestone_days')
      .eq('user_id', user.id)
      .eq('milestone_type', 'global'),
    // Badges
    supabase.rpc('get_user_badges', { p_user_id: user.id }),
  ])

  const rewards = rewardsResult.data
  // V2: Calculate max streak from all habit streaks (handles no records case)
  const streaks = streakResult.data || []
  const currentStreakVal = Math.max(...streaks.map((s: any) => s.current_streak || 0), 0)
  const longestStreakVal = Math.max(...streaks.map((s: any) => s.longest_streak || 0), 0)
  const levelRewardsData = levelRewardsResult.data || []
  const claimedLevels = new Set(levelClaimsResult.data?.map((c: { level: number }) => c.level) || [])
  const claimedMilestones = new Set(milestonesResult.data?.map((m: { milestone_days: number }) => m.milestone_days) || [])
  const badges = badgesResult.data || []

  // Add is_claimed status to level rewards
  const levelRewards = levelRewardsData.map((reward: { level: number; id: string; coin_reward: number; streak_freeze_reward: number; unlock_type: string | null; unlock_value: string | null }) => ({
    ...reward,
    is_claimed: claimedLevels.has(reward.level),
  }))

  // Calculate level from XP (don't trust database level - it might be stale)
  const totalXp = rewards?.total_xp || rewards?.xp || 0
  
  // Calculate actual level from XP
  let calculatedLevel = 1
  let xpRemaining = totalXp
  while (calculatedLevel < 100) {
    const xpForThisLevel = Math.floor(XP_BASE * calculatedLevel * (1 + calculatedLevel * XP_MULTIPLIER))
    if (xpRemaining < xpForThisLevel) break
    xpRemaining -= xpForThisLevel
    calculatedLevel++
  }
  
  const level = calculatedLevel
  const xpForCurrentLevel = Math.floor(XP_BASE * level * (1 + level * XP_MULTIPLIER))
  const currentXp = xpRemaining // XP progress in current level
  const progress = Math.min(100, Math.round((currentXp / xpForCurrentLevel) * 100))

  // Get title for calculated level
  const getTitle = (lvl: number): string => {
    if (lvl >= 96) return 'Legend'
    if (lvl >= 81) return 'Grandmaster'
    if (lvl >= 61) return 'Master'
    if (lvl >= 41) return 'Expert'
    if (lvl >= 26) return 'Practitioner'
    if (lvl >= 11) return 'Apprentice'
    return 'Beginner'
  }

  const levelProgress = {
    level,
    title: getTitle(level),
    currentXp,
    nextLevelXp: xpForCurrentLevel,
    progress,
    totalXp,
  }

  // V2: Streak progress - use habit_streak table
  const streakProgress = {
    globalStreak: currentStreakVal,
    perfectDayStreak: 0, // V2: Calculate from habit_completion if needed
    longestStreak: longestStreakVal,
    lastActivityDate: null, // V2: Calculate from habit_completion if needed
    streakFreezeCount: 0, // V2: Get from streak_freeze table if needed
    perfectDays: 0, // V2: Calculate from habit_completion if needed
  }

  // Build milestones with claim status
  const milestones = STREAK_MILESTONES.map((days) => ({
    milestone: days,
    xp: MILESTONE_REWARDS[days].xp,
    coins: MILESTONE_REWARDS[days].coins,
    claimed: claimedMilestones.has(days),
  }))

  return {
    levelProgress,
    rewards: levelRewards,
    streakProgress,
    milestones,
    badges,
    earnedCount: badges.filter((b: { is_earned: boolean }) => b.is_earned).length,
    totalCount: badges.length,
  }
}

export default async function ProgressPage() {
  const data = await getProgressData()

  if (!data) {
    return (
      <div className="flex h-64 items-center justify-center">
        <p className="text-foreground-muted">Please log in to view your progress</p>
      </div>
    )
  }

  return (
    <Suspense
      fallback={
        <div className="flex h-64 items-center justify-center">
          <LoadingSpinner />
        </div>
      }
    >
      <ProgressPageClient
        initialLevelProgress={data.levelProgress}
        initialRewards={data.rewards}
        initialStreakProgress={data.streakProgress}
        initialMilestones={data.milestones}
        initialBadges={data.badges}
        earnedCount={data.earnedCount}
        totalCount={data.totalCount}
      />
    </Suspense>
  )
}
