import { Suspense } from 'react'
import { cookies } from 'next/headers'
import { createServerClient } from '@supabase/ssr'
import { LoadingSpinner } from '@/components/shared/LoadingSpinner'
import { AchievementsPageClient } from '@/components/features/achievements'

// Server-side data fetching
async function getAchievementsData() {
  const cookieStore = await cookies()
  
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() { return cookieStore.getAll() },
        setAll() {},
      },
    }
  )

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return null

  // V2: Fetch all badges, user's earned badges, rewards, subscription, and featured badges
  const [allBadgesResult, userBadgesResult, rewardsResult, subscriptionResult, featuredBadgesResult] = await Promise.all([
    supabase
      .from('achievement_definition')
      .select('*')
      .order('sort_order', { ascending: true }),
    supabase
      .from('user_achievement')
      .select('achievement_key, earned_at, is_featured, display_order')
      .eq('user_id', user.id),
    supabase
      .from('reward_balance')
      .select('xp, total_xp, level, coins, gems')
      .eq('user_id', user.id)
      .single(),
    supabase
      .from('user_subscription')
      .select('plan_key, status, expires_at')
      .eq('user_id', user.id)
      .single(),
    supabase
      .from('user_achievement')
      .select('id, achievement_key, is_featured, display_order, earned_at')
      .eq('user_id', user.id)
      .eq('is_featured', true)
      .order('display_order', { ascending: true })
      .limit(3),
  ])

  const allBadges = allBadgesResult.data || []
  const userBadges = userBadgesResult.data || []
  const rewards = rewardsResult.data
  const subscription = subscriptionResult.data

  // Check if subscription is active and not expired
  const isActive = subscription?.status === 'active'
  const isExpired = subscription?.expires_at && new Date(subscription.expires_at) < new Date()
  const hasValidPlan = isActive && !isExpired && subscription?.plan_key !== 'free'
  const currentPlan = hasValidPlan ? subscription.plan_key : 'free'

  // Plan badge keys to filter
  const PLAN_BADGE_KEYS = ['pro_member', 'premium_member']

  // Create a map of earned badges
  const earnedMap = new Map(userBadges.map(ub => [ub.achievement_key, ub.earned_at]))

  // Map badges with earned status, filtering plan badges based on current plan
  const badges = allBadges
    .filter(badge => {
      // Filter out plan badges if user doesn't have active plan
      if (PLAN_BADGE_KEYS.includes(badge.key)) {
        if (currentPlan === 'free') return false
        if (badge.key === 'premium_member' && currentPlan !== 'premium') return false
      }
      return true
    })
    .map(badge => ({
      id: badge.id,
      key: badge.key, // Add key for featured badge operations
      name: badge.name,
      description: badge.description,
      icon: badge.icon || 'trophy',
      category: badge.category,
      rarity: badge.rarity || 'common',
      requirement_type: badge.requirement_type,
      requirement_value: badge.requirement_value || (badge.criteria as any)?.value || 1,
      xp_reward: badge.xp_reward || 0,
      coin_reward: badge.coin_reward || 0,
      is_earned: earnedMap.has(badge.key),
      earned_at: earnedMap.get(badge.key),
      current_progress: 0, // Would need to calculate based on user stats
    }))

  // Featured badges - get from database or fallback to first 3 earned
  const dbFeaturedBadges = featuredBadgesResult.data || []
  const badgeKeyMap = new Map(allBadges.map(b => [b.key, b]))
  
  let featuredBadges: Array<{
    id: string
    badge_id: string
    display_order?: number
    badge: {
      id: string
      key?: string
      name: string
      description: string | null
      icon: string
      rarity: string
    }
  }>
  
  if (dbFeaturedBadges.length > 0) {
    // Use featured badges from database
    featuredBadges = dbFeaturedBadges
      .map(fb => {
        const badgeDef = badgeKeyMap.get(fb.achievement_key)
        if (!badgeDef) return null
        return {
          id: fb.id,
          badge_id: fb.achievement_key, // Use achievement_key for API operations
          display_order: fb.display_order || 0,
          badge: {
            id: badgeDef.id,
            key: badgeDef.key,
            name: badgeDef.name,
            description: badgeDef.description,
            icon: badgeDef.icon || 'trophy',
            rarity: badgeDef.rarity || 'common',
          },
        }
      })
      .filter((fb): fb is NonNullable<typeof fb> => fb !== null)
      .sort((a, b) => (a.display_order || 0) - (b.display_order || 0))
  } else {
    // Fallback: first 3 earned badges
    featuredBadges = badges
      .filter(b => b.is_earned)
      .slice(0, 3)
      .map((b, index) => ({
        id: b.id,
        badge_id: b.key || b.id, // Use key for API operations
        display_order: index + 1,
        badge: {
          id: b.id,
          key: b.key,
          name: b.name,
          description: b.description,
          icon: b.icon,
          rarity: b.rarity,
        },
      }))
  }

  // Calculate level from XP (same method as /progress page)
  const XP_BASE = 500
  const XP_MULTIPLIER = 0.1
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
  const currentXp = xpRemaining
  const progress = Math.min(100, Math.round((currentXp / xpForCurrentLevel) * 100))

  // V2: Get title from level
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
    current_xp: currentXp,
    next_level_xp: xpForCurrentLevel,
    total_xp: totalXp,
  }

  return {
    badges,
    featuredBadges,
    levelProgress,
    earnedCount: badges.filter((b: any) => b.is_earned).length,
    totalCount: badges.length,
    coins: rewards?.coins || 0,
    gems: rewards?.gems || 0,
  }
}

export default async function AchievementsPage() {
  const data = await getAchievementsData()

  if (!data) {
    return (
      <div className="flex h-64 items-center justify-center">
        <p className="text-foreground-muted">Please log in to view your achievements</p>
      </div>
    )
  }

  return (
    <Suspense fallback={<div className="flex h-64 items-center justify-center"><LoadingSpinner /></div>}>
      <AchievementsPageClient 
        initialBadges={data.badges}
        initialFeaturedBadges={data.featuredBadges}
        initialLevelProgress={data.levelProgress}
        earnedCount={data.earnedCount}
        totalCount={data.totalCount}
        initialCoins={data.coins}
        initialGems={data.gems}
      />
    </Suspense>
  )
}
