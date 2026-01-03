import { Suspense } from 'react'
import { cookies } from 'next/headers'
import { createServerClient } from '@supabase/ssr'
import { LoadingSpinner } from '@/components/shared/LoadingSpinner'
import { ProfilePageClient } from '@/components/features/profile'
import { User } from 'lucide-react'

// Server-side data fetching
async function getProfileData() {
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

  // XP calculation constants (must match progress page)
  const XP_BASE = 500
  const XP_MULTIPLIER = 0.1

  // Calculate level from total XP
  function calculateLevelFromXP(totalXp: number): { level: number; currentXp: number; nextLevelXp: number; progress: number } {
    let level = 1
    let xpRemaining = totalXp
    
    while (level < 100) {
      const xpForThisLevel = Math.floor(XP_BASE * level * (1 + level * XP_MULTIPLIER))
      if (xpRemaining < xpForThisLevel) break
      xpRemaining -= xpForThisLevel
      level++
    }
    
    const nextLevelXp = Math.floor(XP_BASE * level * (1 + level * XP_MULTIPLIER))
    const progress = Math.min(100, Math.round((xpRemaining / nextLevelXp) * 100))
    
    return { level, currentXp: xpRemaining, nextLevelXp, progress }
  }

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return null

  // V2: Fetch all profile data in parallel
  const [userResult, profileResult, rewardsResult, completionsResult, habitsResult, badgesResult, subscriptionResult] = await Promise.all([
    supabase
      .from('user')
      .select('id, email, created_at')
      .eq('id', user.id)
      .single(),
    supabase
      .from('user_profile')
      .select('*')
      .eq('user_id', user.id)
      .single(),
    supabase
      .from('reward_balance')
      .select('*')
      .eq('user_id', user.id)
      .single(),
    supabase
      .from('habit_completion')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', user.id),
    // Get total active habits
    supabase
      .from('habit')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', user.id)
      .eq('is_active', true)
      .eq('is_deleted', false),
    // Get earned badges count
    supabase
      .from('user_achievement')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', user.id),
    // Get user's subscription plan
    supabase
      .from('user_subscription')
      .select('plan_key, status')
      .eq('user_id', user.id)
      .eq('status', 'active')
      .single(),
  ])

  // V2: Get streak from habit_streak (get all, then find max)
  const { data: streakData } = await supabase
    .from('habit_streak')
    .select('current_streak, longest_streak')
    .eq('user_id', user.id)

  // V2: Calculate max streak from all habit streaks (handles empty array - Math.max(...[]) returns -Infinity)
  const streakValues = (streakData || []).map((s: any) => s.current_streak || 0)
  const longestValues = (streakData || []).map((s: any) => s.longest_streak || 0)
  const currentStreakVal = streakValues.length > 0 ? Math.max(...streakValues) : 0
  const longestStreakVal = longestValues.length > 0 ? Math.max(...longestValues) : 0

  // Calculate perfect days from habit_completion
  // A perfect day is when all active habits were completed on that day
  let perfectDaysCount = 0
  
  // Get completions grouped by date
  const { data: completionsByDate } = await supabase
    .from('habit_completion')
    .select('completion_date, habit_id')
    .eq('user_id', user.id)
  
  if (completionsByDate && completionsByDate.length > 0) {
    // Group completions by date
    const dateCompletions = new Map<string, Set<string>>()
    completionsByDate.forEach((c: any) => {
      if (!dateCompletions.has(c.completion_date)) {
        dateCompletions.set(c.completion_date, new Set())
      }
      dateCompletions.get(c.completion_date)!.add(c.habit_id)
    })
    
    // Get all active habit IDs
    const { data: activeHabits } = await supabase
      .from('habit')
      .select('id')
      .eq('user_id', user.id)
      .eq('is_active', true)
      .eq('is_deleted', false)
    
    const activeHabitIds = new Set((activeHabits || []).map((h: any) => h.id))
    const totalActiveHabits = activeHabitIds.size
    
    // Count perfect days (days where all active habits were completed)
    if (totalActiveHabits > 0) {
      dateCompletions.forEach((completedHabits) => {
        // Check if all active habits were completed on this date
        let allCompleted = true
        activeHabitIds.forEach(habitId => {
          if (!completedHabits.has(habitId)) {
            allCompleted = false
          }
        })
        if (allCompleted && completedHabits.size >= totalActiveHabits) {
          perfectDaysCount++
        }
      })
    }
  }

  // Generate heatmap data from habit_completion table
  const startOfYear = new Date(new Date().getFullYear(), 0, 1).toISOString().split('T')[0]
  const { data: heatmapCompletions } = await supabase
    .from('habit_completion')
    .select('completion_date, habit_id')
    .eq('user_id', user.id)
    .gte('completion_date', startOfYear)
  
  // Group completions by date and count
  const dateMap = new Map<string, { count: number; habits: Set<string> }>()
  ;(heatmapCompletions || []).forEach((c: any) => {
    if (!dateMap.has(c.completion_date)) {
      dateMap.set(c.completion_date, { count: 0, habits: new Set() })
    }
    const entry = dateMap.get(c.completion_date)!
    entry.count++
    entry.habits.add(c.habit_id)
  })
  
  // Convert to heatmap format with levels
  const totalActiveHabits = habitsResult.count || 1
  const heatmapData = Array.from(dateMap.entries()).map(([date, data]) => ({
    date,
    habits_completed: data.count,
    total_habits: totalActiveHabits,
    xp_earned: 0,
    perfect_day: data.habits.size >= totalActiveHabits,
    level: Math.min(4, Math.ceil(data.count / 2)) as 0 | 1 | 2 | 3 | 4,
  }))

  // V2: Build stats from reward_balance and habit_streak tables
  const rewards = rewardsResult.data
  const totalXp = rewards?.total_xp || rewards?.xp || 0
  const levelData = calculateLevelFromXP(totalXp)
  
  const stats = {
    total_xp: totalXp,
    coins: rewards?.coins || 0,
    level: levelData.level,
    current_xp: levelData.currentXp,
    next_level_xp: levelData.nextLevelXp,
    level_progress: levelData.progress,
    current_streak: currentStreakVal,
    longest_streak: longestStreakVal,
    perfect_days: perfectDaysCount,
    total_completions: completionsResult.count || 0,
    total_habits: habitsResult.count || 0,
    badges_earned: badgesResult.count || 0,
  }

  // Format heatmap response
  const heatmapResponse = {
    data: heatmapData,
    total_days: heatmapData.filter((d: any) => d.habits_completed > 0).length,
    perfect_days: perfectDaysCount,
    current_streak: stats.current_streak,
  }

  // V2: Merge user and profile data
  const profile = {
    id: userResult.data?.id,
    email: userResult.data?.email,
    created_at: userResult.data?.created_at,
    plan: subscriptionResult.data?.plan_key || 'free',
    ...profileResult.data,
  }

  return {
    profile,
    stats,
    heatmap: heatmapResponse,
  }
}

export default async function ProfilePage() {
  const data = await getProfileData()

  if (!data || !data.profile) {
    return (
      <div className="rounded-2xl border border-border bg-surface p-8 text-center">
        <User size={48} className="mx-auto mb-4 text-foreground-muted" />
        <h2 className="text-xl font-semibold">Profile not found</h2>
        <p className="text-foreground-muted">Please log in to view your profile</p>
      </div>
    )
  }

  return (
    <Suspense fallback={<div className="flex h-64 items-center justify-center"><LoadingSpinner /></div>}>
      <ProfilePageClient 
        initialProfile={data.profile} 
        initialStats={data.stats} 
        initialHeatmap={data.heatmap} 
      />
    </Suspense>
  )
}
