import { notFound } from 'next/navigation'
import { cookies } from 'next/headers'
import { createServerClient } from '@supabase/ssr'
import { createClient } from '@supabase/supabase-js'
import { PublicProfileView } from '@/components/features/profile'

interface Props {
  params: Promise<{ username: string }>
}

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

// Use service role to get consistent public data
async function getPublicProfile(username: string, currentUserId: string | null) {
  const supabaseAdmin = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  )

  // Fetch profile from user_profile
  const { data: profile, error: profileError } = await supabaseAdmin
    .from('user_profile')
    .select('user_id, username, display_name, bio, avatar_url, avatar_config, privacy_level, is_public, created_at')
    .eq('username', username)
    .single()

  if (profileError || !profile) {
    console.log('Profile not found for username:', username, profileError)
    return null
  }

  // Check privacy - allow if is_public=true OR privacy_level='public'
  if (!profile.is_public && profile.privacy_level !== 'public') {
    console.log('Profile is private:', username)
    return null
  }

  // Check if user is banned
  const { data: userData } = await supabaseAdmin
    .from('user')
    .select('is_banned')
    .eq('id', profile.user_id)
    .single()

  if (userData?.is_banned) return null

  // Fetch public stats from reward_balance (get total_xp to calculate level)
  const { data: rewards } = await supabaseAdmin
    .from('reward_balance')
    .select('total_xp, xp')
    .eq('user_id', profile.user_id)
    .single()

  // Get streak from habit_streak (get all, then find max)
  const { data: streakData, error: streakError } = await supabaseAdmin
    .from('habit_streak')
    .select('current_streak, longest_streak')
    .eq('user_id', profile.user_id)

  if (streakError) {
    console.log('Error fetching streak data:', streakError)
  }

  // Calculate max streak (handles empty array)
  const streakValues = (streakData || []).map((s: any) => s.current_streak || 0)
  const longestValues = (streakData || []).map((s: any) => s.longest_streak || 0)
  let currentStreakVal = streakValues.length > 0 ? Math.max(...streakValues) : 0
  let longestStreakVal = longestValues.length > 0 ? Math.max(...longestValues) : 0

  // Fallback: Calculate streak from habit_completion if habit_streak is empty
  if (currentStreakVal === 0 && longestStreakVal === 0) {
    const { data: completions } = await supabaseAdmin
      .from('habit_completion')
      .select('completion_date')
      .eq('user_id', profile.user_id)
      .order('completion_date', { ascending: false })

    if (completions && completions.length > 0) {
      // Get unique dates
      const uniqueDates = Array.from(new Set(completions.map(c => c.completion_date))).sort().reverse()
      
      // Calculate current streak
      const today = new Date()
      const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`
      const yesterday = new Date(today)
      yesterday.setDate(yesterday.getDate() - 1)
      const yesterdayStr = `${yesterday.getFullYear()}-${String(yesterday.getMonth() + 1).padStart(2, '0')}-${String(yesterday.getDate()).padStart(2, '0')}`
      
      let streak = 0
      let checkDate = uniqueDates[0] === todayStr || uniqueDates[0] === yesterdayStr ? new Date(uniqueDates[0]) : null
      
      if (checkDate) {
        for (const dateStr of uniqueDates) {
          const expectedDate = `${checkDate.getFullYear()}-${String(checkDate.getMonth() + 1).padStart(2, '0')}-${String(checkDate.getDate()).padStart(2, '0')}`
          if (dateStr === expectedDate) {
            streak++
            checkDate.setDate(checkDate.getDate() - 1)
          } else {
            break
          }
        }
      }
      
      currentStreakVal = streak
      longestStreakVal = Math.max(streak, uniqueDates.length > 0 ? 1 : 0)
    }
  }

  // Count active habits
  const { data: activeHabits } = await supabaseAdmin
    .from('habit')
    .select('id')
    .eq('user_id', profile.user_id)
    .eq('is_active', true)
    .eq('is_deleted', false)

  const habitsCount = activeHabits?.length || 0
  const activeHabitIds = new Set((activeHabits || []).map((h: any) => h.id))

  // Count completions
  const { count: completionsCount } = await supabaseAdmin
    .from('habit_completion')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', profile.user_id)

  // Get user's subscription plan with plan details
  const { data: subscription } = await supabaseAdmin
    .from('user_subscription')
    .select('plan_key')
    .eq('user_id', profile.user_id)
    .eq('status', 'active')
    .single()

  // Fetch plan colors and badge from subscription_plan table
  // Try to get colors for the user's plan, or default to 'free' plan colors
  const planKey = subscription?.plan_key || 'free'
  let planColors = null
  
  const { data: planData, error: planError } = await supabaseAdmin
    .from('subscription_plan')
    .select('badge_icon, badge_name, color_primary, color_bg')
    .eq('key', planKey)
    .single()
  
  if (planData && (planData.color_primary || planData.color_bg)) {
    planColors = planData
  }
  
  // Debug log
  console.log('Profile colors debug:', { planKey, planData, planError, planColors })

  // Calculate perfect days from habit_completion
  let perfectDaysCount = 0
  if (habitsCount > 0) {
    const { data: completionsByDate } = await supabaseAdmin
      .from('habit_completion')
      .select('completion_date, habit_id')
      .eq('user_id', profile.user_id)

    if (completionsByDate && completionsByDate.length > 0) {
      // Group completions by date
      const dateCompletions = new Map<string, Set<string>>()
      completionsByDate.forEach((c: any) => {
        if (!dateCompletions.has(c.completion_date)) {
          dateCompletions.set(c.completion_date, new Set())
        }
        dateCompletions.get(c.completion_date)!.add(c.habit_id)
      })

      // Count perfect days (days where all active habits were completed)
      dateCompletions.forEach((completedHabits) => {
        let allCompleted = true
        activeHabitIds.forEach(habitId => {
          if (!completedHabits.has(habitId)) {
            allCompleted = false
          }
        })
        if (allCompleted && completedHabits.size >= habitsCount) {
          perfectDaysCount++
        }
      })
    }
  }

  // Calculate level from total_xp (same formula as progress/leaderboard pages)
  const totalXp = rewards?.total_xp || rewards?.xp || 0
  const calculatedLevel = calculateLevel(totalXp)

  // Check friendship status if current user is logged in
  let friendshipStatus: 'none' | 'pending' | 'accepted' | 'blocked' = 'none'
  if (currentUserId && currentUserId !== profile.user_id) {
    const { data: friendship } = await supabaseAdmin
      .from('friendship')
      .select('status')
      .or(`and(user_id.eq.${currentUserId},friend_id.eq.${profile.user_id}),and(user_id.eq.${profile.user_id},friend_id.eq.${currentUserId})`)
      .single()
    
    if (friendship) {
      friendshipStatus = friendship.status as 'pending' | 'accepted' | 'blocked'
    }
  }

  return {
    profile: {
      user_id: profile.user_id,
      username: profile.username,
      display_name: profile.display_name,
      bio: profile.bio,
      avatar_config: profile.avatar_config || { style: 'adventurer', seed: profile.username || 'user' },
      created_at: profile.created_at,
      plan: subscription?.plan_key || 'free',
    },
    stats: {
      level: calculatedLevel,
      current_streak: currentStreakVal,
      longest_streak: longestStreakVal,
      perfect_days: perfectDaysCount,
      total_habits: habitsCount,
      total_completions: completionsCount || 0,
    },
    friendshipStatus,
    planColors,
  }
}

export default async function PublicProfilePage({ params }: Props) {
  const { username } = await params
  
  // Get current user if logged in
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
  const currentUserId = user?.id || null
  
  const data = await getPublicProfile(username, currentUserId)

  if (!data) {
    notFound()
  }

  return (
    <PublicProfileView 
      profile={data.profile} 
      stats={data.stats} 
      plan={data.profile.plan as 'free' | 'pro' | 'premium'}
      currentUserId={currentUserId}
      friendshipStatus={data.friendshipStatus}
      planColors={data.planColors}
    />
  )
}
