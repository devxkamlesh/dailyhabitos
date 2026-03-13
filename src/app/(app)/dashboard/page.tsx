import { Suspense } from 'react'
import { cookies } from 'next/headers'
import { createServerClient } from '@supabase/ssr'
import { LoadingSpinner } from '@/components/shared/LoadingSpinner'
import { HabitsList } from '@/components/features/dashboard/HabitsList'
import { TodayEvents } from '@/components/features/dashboard/TodayEvents'
import { TodayTasks } from '@/components/features/dashboard/TodayTasks'
import { DashboardChart } from '@/components/features/dashboard/DashboardChart'
import { AnnouncementBanner } from '@/components/features/dashboard/AnnouncementBanner'
import { MonthlyTrackerSection } from '@/components/features/dashboard/MonthlyTrackerSection'
import { PersonalizedGreeting } from '@/components/features/dashboard/PersonalizedGreeting'
import { AdSlot } from '@/components/ads'
import { DashboardAnimationWrapper } from '@/components/features/dashboard/DashboardAnimationWrapper'
import { AnimatedStatCard } from '@/components/features/dashboard/AnimatedStatCard'
import { DashboardSkeleton } from '@/components/features/dashboard/DashboardSkeleton'
import { QuickActionsFAB } from '@/components/features/dashboard/QuickActionsFAB'

async function getDashboardData() {
  const cookieStore = await cookies()
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { cookies: { getAll() { return cookieStore.getAll() }, setAll() {} } }
  )

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return null

  const now = new Date()
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
  
  // For chart: fetch last 30 days of data
  const thirtyDaysAgo = new Date(now)
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 29)
  const startDate30Days = `${thirtyDaysAgo.getFullYear()}-${String(thirtyDaysAgo.getMonth() + 1).padStart(2, '0')}-${String(thirtyDaysAgo.getDate()).padStart(2, '0')}`

  // Fetch ALL active habits first (without filtering by today's completion)
  const habitsResult = await supabase
    .from('habit')
    .select('*')
    .eq('user_id', user.id)
    .eq('is_active', true)
    .eq('is_deleted', false)
    .order('sort_order', { ascending: true })

  const activeHabitsMap = new Map((habitsResult.data || []).map((h: any) => [h.id, { type: h.type, target_value: h.target_value || 1 }]))
  const activeHabitIds = Array.from(activeHabitsMap.keys())

  // Fetch today's completions separately
  const todayCompletionsResult = activeHabitIds.length > 0
    ? await supabase
        .from('habit_completion')
        .select('habit_id, value, notes, xp_earned, completed_at')
        .eq('user_id', user.id)
        .in('habit_id', activeHabitIds)
        .eq('completion_date', today)
    : { data: [] }

  // Create a map of today's completions by habit_id
  const todayCompletionsMap = new Map(
    (todayCompletionsResult.data || []).map((c: any) => [c.habit_id, c])
  )

  const [rewardsResult, logsResult, subscriptionResult, profileResult] = await Promise.all([
    supabase.from('reward_balance').select('xp, total_xp, coins, gems, level').eq('user_id', user.id).single(),
    activeHabitIds.length > 0
      ? supabase.from('habit_completion').select('completion_date, habit_id, value').eq('user_id', user.id).in('habit_id', activeHabitIds).gte('completion_date', startDate30Days).lte('completion_date', today)
      : Promise.resolve({ data: [] }),
    supabase.from('user_subscription').select('plan_key').eq('user_id', user.id).eq('status', 'active').single(),
    supabase.from('user_profile').select('display_name, full_name').eq('user_id', user.id).single(),
  ])

  const isLogCompleted = (log: any) => {
    const habit = activeHabitsMap.get(log.habit_id)
    if (!habit) return false
    return habit.type === 'numeric' ? (log.value || 0) >= habit.target_value : true
  }

  const habits = (habitsResult.data || []).map((habit: any) => {
    const log = todayCompletionsMap.get(habit.id)
    const currentValue = log?.value || 0
    const completedToday = habit.type === 'numeric' ? currentValue >= (habit.target_value || 1) : !!log
    return { ...habit, completed_today: completedToday, current_value: currentValue, requires_focus: habit.requires_focus || false }
  })

  const todayCompletedCount = habits.filter((h: any) => h.completed_today).length
  const totalHabits = habits.length || 1
  const logsByDate: Record<string, Set<string>> = {}
  ;(logsResult.data || []).forEach((log: any) => {
    if (isLogCompleted(log)) {
      if (!logsByDate[log.completion_date]) logsByDate[log.completion_date] = new Set()
      logsByDate[log.completion_date].add(log.habit_id)
    }
  })

  // Build 30 days of data
  const monthlyData = Array.from({ length: 30 }, (_, i) => {
    const date = new Date(now)
    date.setDate(date.getDate() - (29 - i))
    const day = i + 1
    const dateStr = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
    const isToday = dateStr === today
    const completed = isToday ? todayCompletedCount : (logsByDate[dateStr]?.size || 0)
    return { day, completed, total: totalHabits, percentage: Math.round((completed / totalHabits) * 100), date: dateStr }
  })

  const { data: streakData } = await supabase.from('habit_streak').select('current_streak').eq('user_id', user.id)
  const currentStreak = Math.max(...(streakData || []).map((s: any) => s.current_streak || 0), 0)

  const userName = profileResult.data?.display_name || profileResult.data?.full_name || user.user_metadata?.full_name || user.email?.split('@')[0] || 'there'

  return {
    habits, 
    rewards: rewardsResult.data || { xp: 0, total_xp: 0, coins: 0, gems: 0, level: 1 }, 
    currentStreak, 
    monthlyData,
    currentMonth: now.toLocaleDateString('en-US', { month: 'long', year: 'numeric' }),
    userName,
    todayCompletedCount,
    totalHabits: habits.length,
    showAds: !subscriptionResult.data?.plan_key || subscriptionResult.data.plan_key === 'free',
  }
}

async function DashboardContent() {
  const data = await getDashboardData()
  if (!data) return <div className="flex h-64 items-center justify-center"><p className="text-foreground-muted">Please log in to view your dashboard</p></div>

  const { habits, rewards, currentStreak, monthlyData, currentMonth, showAds, userName, todayCompletedCount, totalHabits } = data
  const completed = habits.filter((h: any) => h.completed_today).length
  const total = habits.length
  const percentage = total > 0 ? Math.round((completed / total) * 100) : 0
  const focusMinutes = habits.filter((h: any) => h.type === 'numeric' && h.target_unit === 'minutes' && h.completed_today).reduce((sum: number, h: any) => sum + (h.current_value || 0), 0)

  return (
    <>
    <DashboardAnimationWrapper>
      <AnnouncementBanner />

      {/* Personalized Greeting */}
      <PersonalizedGreeting 
        userName={userName}
        currentStreak={currentStreak}
        completedToday={todayCompletedCount}
        totalHabits={totalHabits}
      />

      {/* Stat Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <AnimatedStatCard label="Completed" value={completed} suffix={`/${total}`} iconName="check" color="text-accent-success" bgColor="bg-accent-success/10" index={0} />
        <AnimatedStatCard label="Completion" value={percentage} suffix="%" iconName="target" color="text-primary" bgColor="bg-primary/10" index={1} />
        <AnimatedStatCard label="Streak" value={currentStreak} suffix=" days" iconName="flame" color="text-accent-warning" bgColor="bg-accent-warning/10" index={2} />
        <AnimatedStatCard label="Focus" value={focusMinutes} suffix=" min" iconName="timer" color="text-accent-purple" bgColor="bg-accent-purple/10" index={3} />
      </div>

      <DashboardChart monthlyData={monthlyData} currentMonth={currentMonth} />
      
      {/* Monthly Habit Tracker */}
      <Suspense fallback={<div className="p-5 bg-card rounded-2xl border border-border min-h-[200px] flex items-center justify-center"><LoadingSpinner /></div>}>
        <MonthlyTrackerSection />
      </Suspense>

      {/* Today's Habits, Tasks & Events */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Suspense fallback={<div className="p-5 bg-card rounded-2xl border border-border min-h-[400px] flex items-center justify-center"><LoadingSpinner /></div>}>
          <HabitsList initialHabits={habits} percentage={percentage} />
        </Suspense>

        <Suspense fallback={<div className="p-5 bg-card rounded-2xl border border-border min-h-[400px] flex items-center justify-center"><LoadingSpinner /></div>}>
          <TodayTasks />
        </Suspense>

        <Suspense fallback={<div className="p-5 bg-card rounded-2xl border border-border min-h-[400px] flex items-center justify-center"><LoadingSpinner /></div>}>
          <TodayEvents />
        </Suspense>
      </div>

      {/* Ad at bottom */}
      {showAds && <AdSlot placement="dashboard" className="w-full" />}
    </DashboardAnimationWrapper>
    
    {/* Quick Actions FAB - Outside wrapper for proper fixed positioning */}
    <QuickActionsFAB />
  </>
  )
}

export default function DashboardPage() {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <DashboardContent />
    </Suspense>
  )
}
