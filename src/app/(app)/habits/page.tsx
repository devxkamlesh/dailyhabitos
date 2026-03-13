import { Suspense } from 'react'
import { cookies } from 'next/headers'
import { createServerClient } from '@supabase/ssr'
import { HabitsPageClient } from '@/components/features/habits'
import { HabitsPageSkeleton } from '@/components/features/habits/HabitsPageSkeleton'

// Server-side data fetching
async function getHabitsData() {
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

  // Use local date for consistency with dashboard (not UTC)
  const now = new Date()
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`

  // V2: Fetch habits and streak in parallel
  const [habitsResult, streakResult, completionsResult] = await Promise.all([
    // Get ALL active habits first (without filtering by today's completion)
    supabase
      .from('habit')
      .select('*')
      .eq('user_id', user.id)
      .eq('is_active', true)
      .eq('is_deleted', false)
      .order('sort_order', { ascending: true }),
    // V2: Get all streaks and find max (handles no records case)
    supabase
      .from('habit_streak')
      .select('current_streak, longest_streak')
      .eq('user_id', user.id),
    // Get today's completions separately
    supabase
      .from('habit_completion')
      .select('habit_id, id, value, notes, xp_earned, completed_at')
      .eq('user_id', user.id)
      .eq('completion_date', today)
  ])

  // Create a map of today's completions by habit_id
  const completionsMap = new Map(
    (completionsResult.data || []).map((c: any) => [c.habit_id, c])
  )

  // V2: Calculate max streak from all habit streaks
  const streaks = streakResult.data || []
  const globalStreak = Math.max(...streaks.map(s => s.current_streak || 0), 0)
  const longestStreak = Math.max(...streaks.map(s => s.longest_streak || 0), 0)

  // Transform habits data with consistent completion logic
  const transformedHabits = (habitsResult.data || []).map((habit: any) => {
    const log = completionsMap.get(habit.id)
    const currentValue = log?.value || 0
    const targetValue = habit.target_value || 1
    
    // V2: Consistent completion logic:
    // - Numeric habits: current_value >= target_value
    // - Boolean habits: record exists = completed
    const completedToday = habit.type === 'numeric'
      ? currentValue >= targetValue
      : !!log
    
    return {
      ...habit,
      completed_today: completedToday,
      current_value: currentValue,
    }
  })

  return { 
    habits: transformedHabits,
    globalStreak,
    longestStreak
  }
}

export default async function HabitsPage() {
  const data = await getHabitsData()

  if (!data) {
    return (
      <div className="flex h-64 items-center justify-center">
        <p className="text-foreground-muted">Please log in to view your habits</p>
      </div>
    )
  }

  return (
    <Suspense fallback={<HabitsPageSkeleton />}>
      <HabitsPageClient 
        initialHabits={data.habits} 
        globalStreak={data.globalStreak}
        longestStreak={data.longestStreak}
      />
    </Suspense>
  )
}
