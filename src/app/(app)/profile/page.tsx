import { redirect } from 'next/navigation'
import { createClient } from '@/lib/db/server'
import { getCurrentUser } from '@/lib/auth/server'
import { ProfilePageClient } from '@/components/features/profile'
import { badgesFor } from '@/lib/badges'

export const metadata = { title: 'Profile' }

/** The numbers and the year. They still read the old habit tables, so they stay empty until habits move (phase 4). */
async function habitNumbers(user: { id: string }) {
  const supabase = await createClient()

  const [completionsResult, habitsResult] = await Promise.all([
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
    perfect_day: data.habits.size >= totalActiveHabits,
    level: Math.min(4, Math.ceil(data.count / 2)) as 0 | 1 | 2 | 3 | 4,
  }))

  const stats = {
    current_streak: currentStreakVal,
    longest_streak: longestStreakVal,
    perfect_days: perfectDaysCount,
    total_completions: completionsResult.count || 0,
    total_habits: habitsResult.count || 0,
    badges_earned: badgesFor(longestStreakVal).filter((b) => b.earned).length,
  }

  // Format heatmap response
  const heatmapResponse = {
    data: heatmapData,
    total_days: heatmapData.filter((d: any) => d.habits_completed > 0).length,
    perfect_days: perfectDaysCount,
    current_streak: stats.current_streak,
  }

  return { stats, heatmap: heatmapResponse }
}

export default async function ProfilePage() {
  const user = await getCurrentUser()
  if (!user) redirect('/auth/expired?next=/profile')
  return <ProfilePageClient user={user} {...await habitNumbers(user)} />
}
