/**
 * Advanced Analytics API
 * GET /api/analytics/advanced
 * Returns comprehensive analytics data for the user
 * 
 * Features:
 * - Rate limiting: 10 requests per minute per user
 * - In-memory caching: 5-minute TTL per user
 */

export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

// ============================================
// Rate Limiting & Caching
// ============================================

interface RateLimitEntry {
  count: number
  resetAt: number
}

interface CacheEntry {
  data: unknown
  expiresAt: number
}

// In-memory stores (consider Redis for multi-instance deployments)
const rateLimitStore = new Map<string, RateLimitEntry>()
const cacheStore = new Map<string, CacheEntry>()

const RATE_LIMIT_WINDOW = 60 * 1000 // 1 minute
const RATE_LIMIT_MAX = 10 // 10 requests per minute
const CACHE_TTL = 5 * 60 * 1000 // 5 minutes

function checkRateLimit(userId: string): { allowed: boolean; remaining: number; resetIn: number } {
  const now = Date.now()
  const key = `analytics:${userId}`
  const entry = rateLimitStore.get(key)
  
  if (!entry || now > entry.resetAt) {
    rateLimitStore.set(key, { count: 1, resetAt: now + RATE_LIMIT_WINDOW })
    return { allowed: true, remaining: RATE_LIMIT_MAX - 1, resetIn: RATE_LIMIT_WINDOW }
  }
  
  if (entry.count >= RATE_LIMIT_MAX) {
    return { allowed: false, remaining: 0, resetIn: entry.resetAt - now }
  }
  
  entry.count++
  return { allowed: true, remaining: RATE_LIMIT_MAX - entry.count, resetIn: entry.resetAt - now }
}

function getCachedData(userId: string): unknown | null {
  const key = `analytics:${userId}`
  const entry = cacheStore.get(key)
  
  if (!entry || Date.now() > entry.expiresAt) {
    cacheStore.delete(key)
    return null
  }
  
  return entry.data
}

function setCachedData(userId: string, data: unknown): void {
  const key = `analytics:${userId}`
  cacheStore.set(key, { data, expiresAt: Date.now() + CACHE_TTL })
}

// Cleanup old entries periodically (every 10 minutes)
setInterval(() => {
  const now = Date.now()
  for (const [key, entry] of rateLimitStore.entries()) {
    if (now > entry.resetAt) rateLimitStore.delete(key)
  }
  for (const [key, entry] of cacheStore.entries()) {
    if (now > entry.expiresAt) cacheStore.delete(key)
  }
}, 10 * 60 * 1000)

export async function GET(req: NextRequest) {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const userId = user.id
    
    // Rate limiting
    const rateLimit = checkRateLimit(userId)
    if (!rateLimit.allowed) {
      return NextResponse.json(
        { error: 'Too many requests', retryAfter: Math.ceil(rateLimit.resetIn / 1000) },
        { 
          status: 429,
          headers: {
            'X-RateLimit-Remaining': '0',
            'X-RateLimit-Reset': String(Math.ceil(rateLimit.resetIn / 1000)),
            'Retry-After': String(Math.ceil(rateLimit.resetIn / 1000)),
          }
        }
      )
    }
    
    // Check cache first
    const cachedData = getCachedData(userId)
    if (cachedData) {
      return NextResponse.json(cachedData, {
        headers: {
          'X-Cache': 'HIT',
          'X-RateLimit-Remaining': String(rateLimit.remaining),
        }
      })
    }

    const now = new Date()
    const today = now.toISOString().split('T')[0]
    
    // Date ranges
    const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
    const monthAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
    const yearAgo = new Date(now.getTime() - 365 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]

    // Parallel queries for performance
    const [
      habitsResult,
      completionsResult,
      streaksResult,
      focusResult,
      journalResult,
      rewardsResult,
      subscriptionResult,
    ] = await Promise.all([
      // Active habits
      supabase
        .from('habit')
        .select('id, name, icon, category, reminder_time, created_at')
        .eq('user_id', userId)
        .eq('is_active', true)
        .eq('is_deleted', false),
      
      // Completions (last year for heatmap)
      supabase
        .from('habit_completion')
        .select('id, habit_id, completion_date, completed_at, xp_earned, coins_earned')
        .eq('user_id', userId)
        .gte('completion_date', yearAgo)
        .order('completion_date', { ascending: false }),
      
      // Streaks
      supabase
        .from('habit_streak')
        .select('habit_id, current_streak, longest_streak, last_completion_date')
        .eq('user_id', userId),
      
      // Focus sessions (last 30 days)
      supabase
        .from('focus_session')
        .select('id, duration_minutes, started_at, status')
        .eq('user_id', userId)
        .gte('started_at', monthAgo),
      
      // Journal entries (last 30 days)
      supabase
        .from('journal_entry')
        .select('id, entry_date, mood, mood_score, word_count')
        .eq('user_id', userId)
        .gte('entry_date', monthAgo)
        .order('entry_date', { ascending: false }),
      
      // Rewards
      supabase
        .from('reward_balance')
        .select('xp, total_xp, coins, level')
        .eq('user_id', userId)
        .single(),
      
      // Subscription
      supabase
        .from('user_subscription')
        .select('plan_key')
        .eq('user_id', userId)
        .eq('status', 'active')
        .single(),
    ])

    const habits = habitsResult.data || []
    const completions = completionsResult.data || []
    const streaks = streaksResult.data || []
    const focusSessions = focusResult.data || []
    const journalEntries = journalResult.data || []
    const rewards = rewardsResult.data || { xp: 0, total_xp: 0, coins: 0, level: 1 }
    const plan = subscriptionResult.data?.plan_key || 'free'

    // Process data
    const streakMap = new Map(streaks.map(s => [s.habit_id, s]))
    
    // Calculate heatmap data (last 365 days)
    const heatmapData = generateHeatmapData(completions, habits, yearAgo, today)
    
    // Calculate weekly data
    const weeklyData = generateWeeklyData(completions, habits, weekAgo, today)
    
    // Calculate category breakdown
    const categoryBreakdown = generateCategoryBreakdown(habits, completions, streakMap, monthAgo)
    
    // Calculate focus stats
    const focusStats = generateFocusStats(focusSessions)
    
    // Calculate mood data
    const moodData = generateMoodData(journalEntries, completions)
    
    // Calculate energy flow (24-hour activity)
    const energyFlow = generateEnergyFlow(completions, focusSessions, journalEntries, monthAgo)
    
    // Calculate weekly rhythm
    const weeklyRhythm = generateWeeklyRhythm(completions, focusSessions, monthAgo)
    
    // Calculate habit correlations
    const habitCorrelations = generateHabitCorrelations(habits, completions, monthAgo)
    
    // Generate insights
    const insights = generateInsights(
      habits, completions, streaks, focusSessions, journalEntries, 
      weeklyData, categoryBreakdown, moodData
    )
    
    // Calculate streak predictions
    const streakPredictions = generateStreakPredictions(habits, streaks, completions, weeklyRhythm)
    
    // Calculate scores
    const scores = calculateScores(
      weeklyData, focusStats, moodData, streaks, completions, habits
    )

    // Today's stats
    const todayCompletions = completions.filter(c => c.completion_date === today)
    const completionRate = habits.length > 0 
      ? Math.round((todayCompletions.length / habits.length) * 100) 
      : 0

    // Current and longest streak
    const currentStreak = Math.max(...streaks.map(s => s.current_streak), 0)
    const longestStreak = Math.max(...streaks.map(s => s.longest_streak), 0)

    // Monthly stats
    const monthCompletions = completions.filter(c => c.completion_date >= monthAgo)
    const monthlyStats = generateMonthlyStats(monthCompletions, habits, monthAgo)

    // Weekly trend
    const thisWeekAvg = weeklyData.slice(-7).reduce((sum, d) => sum + d.percentage, 0) / 7
    const lastWeekCompletions = completions.filter(c => {
      const d = new Date(c.completion_date)
      const twoWeeksAgo = new Date(now.getTime() - 14 * 24 * 60 * 60 * 1000)
      return d >= twoWeeksAgo && d < new Date(weekAgo)
    })
    const lastWeekDays = 7
    const lastWeekAvg = lastWeekDays > 0 
      ? (lastWeekCompletions.length / (habits.length * lastWeekDays)) * 100 
      : 0
    const weeklyTrend = thisWeekAvg - lastWeekAvg

    const responseData = {
      // Basic
      totalHabits: habits.length,
      activeHabits: habits.length,
      completionRate,
      currentStreak,
      longestStreak,
      
      // Weekly
      weeklyData,
      weeklyTrend: Math.round(weeklyTrend),
      
      // Categories
      categoryBreakdown,
      
      // Plan & Rewards
      plan,
      rewards: {
        xp: rewards.xp,
        totalXp: rewards.total_xp,
        level: rewards.level,
        coins: rewards.coins,
      },
      
      // Monthly
      monthlyStats,
      
      // Advanced
      heatmapData,
      trendData: weeklyData.map((day, index) => ({
        label: day.day,
        totalHabits: day.total,
        completed: day.completed,
        completionRate: day.percentage,
        xpEarned: day.xpEarned,
        hasMilestone: day.completed === day.total && day.total > 0, // Perfect day
      })),
      focusStats,
      moodData,
      moodAverage: moodData.length > 0 
        ? Math.round(moodData.reduce((sum, m) => sum + m.mood, 0) / moodData.length * 10) / 10 
        : 0,
      moodTrend: calculateMoodTrend(moodData),
      habitCorrelations,
      anchorHabit: habitCorrelations.find(h => h.isAnchor),
      energyFlow,
      peakEnergyHours: energyFlow
        .sort((a, b) => b.totalActivity - a.totalActivity)
        .slice(0, 3)
        .map(e => e.hour),
      weeklyRhythm,
      powerDays: weeklyRhythm.filter(d => d.isPowerDay).map(d => d.day),
      recoveryDays: weeklyRhythm.filter(d => d.isRecoveryDay).map(d => d.day),
      
      // Intelligence
      insights,
      streakPredictions,
      
      // Scores
      ...scores,
    }
    
    // Cache the response
    setCachedData(userId, responseData)
    
    return NextResponse.json(responseData, {
      headers: {
        'X-Cache': 'MISS',
        'X-RateLimit-Remaining': String(rateLimit.remaining),
        'Cache-Control': 'private, max-age=300', // 5 minutes
      }
    })
  } catch (error) {
    console.error('Analytics error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}


// ============================================
// Helper Functions
// ============================================

interface Habit { id: string; name: string; icon: string; category: string; reminder_time: string | null; created_at: string }
interface Completion { id: string; habit_id: string; completion_date: string; completed_at: string; xp_earned: number; coins_earned: number }
interface Streak { habit_id: string; current_streak: number; longest_streak: number; last_completion_date: string | null }
interface FocusSession { id: string; duration_minutes: number; started_at: string; status: string }
interface JournalEntry { id: string; entry_date: string; mood: string | null; mood_score: number | null; word_count: number }

function generateHeatmapData(
  completions: Completion[], 
  habits: Habit[], 
  startDate: string, 
  endDate: string
) {
  const heatmap: { date: string; completionRate: number; habitsCompleted: number; habitsTotal: number; isPerfect: boolean }[] = []
  const completionsByDate = new Map<string, number>()
  
  completions.forEach(c => {
    const count = completionsByDate.get(c.completion_date) || 0
    completionsByDate.set(c.completion_date, count + 1)
  })

  const start = new Date(startDate)
  const end = new Date(endDate)
  const habitCount = habits.length || 1

  for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
    const dateStr = d.toISOString().split('T')[0]
    const completed = completionsByDate.get(dateStr) || 0
    const rate = Math.round((completed / habitCount) * 100)
    
    heatmap.push({
      date: dateStr,
      completionRate: rate,
      habitsCompleted: completed,
      habitsTotal: habitCount,
      isPerfect: completed >= habitCount && habitCount > 0,
    })
  }

  return heatmap
}

function generateWeeklyData(
  completions: Completion[], 
  habits: Habit[], 
  startDate: string, 
  endDate: string
) {
  const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
  const weekly: { day: string; date: string; completed: number; total: number; xpEarned: number; percentage: number }[] = []
  const habitCount = habits.length || 1

  for (let i = 6; i >= 0; i--) {
    const d = new Date()
    d.setDate(d.getDate() - i)
    const dateStr = d.toISOString().split('T')[0]
    const dayCompletions = completions.filter(c => c.completion_date === dateStr)
    const completed = dayCompletions.length
    const xpEarned = dayCompletions.reduce((sum, c) => sum + (c.xp_earned || 0), 0)

    weekly.push({
      day: days[d.getDay()],
      date: dateStr,
      completed,
      total: habitCount,
      xpEarned,
      percentage: Math.round((completed / habitCount) * 100),
    })
  }

  return weekly
}

function generateCategoryBreakdown(
  habits: Habit[], 
  completions: Completion[], 
  streakMap: Map<string, Streak>,
  startDate: string
) {
  const categories = new Map<string, { count: number; completions: number; streakSum: number }>()
  
  habits.forEach(h => {
    const cat = h.category || 'general'
    const existing = categories.get(cat) || { count: 0, completions: 0, streakSum: 0 }
    const habitCompletions = completions.filter(c => c.habit_id === h.id && c.completion_date >= startDate).length
    const streak = streakMap.get(h.id)?.current_streak || 0
    
    categories.set(cat, {
      count: existing.count + 1,
      completions: existing.completions + habitCompletions,
      streakSum: existing.streakSum + streak,
    })
  })

  return Array.from(categories.entries())
    .map(([category, data]) => ({
      category,
      count: data.count,
      totalCompletions: data.completions,
      completionRate: data.count > 0 ? Math.round((data.completions / (data.count * 30)) * 100) : 0,
      avgStreak: data.count > 0 ? Math.round(data.streakSum / data.count) : 0,
    }))
    .sort((a, b) => b.completionRate - a.completionRate)
}

function generateFocusStats(sessions: FocusSession[]) {
  const completed = sessions.filter(s => s.status === 'completed')
  const totalMinutes = completed.reduce((sum, s) => sum + s.duration_minutes, 0)
  
  // Peak hour calculation
  const hourCounts = new Array(24).fill(0)
  completed.forEach(s => {
    const hour = new Date(s.started_at).getHours()
    hourCounts[hour]++
  })
  const peakHour = hourCounts.indexOf(Math.max(...hourCounts))

  // This week
  const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)
  const weekSessions = sessions.filter(s => new Date(s.started_at) >= weekAgo)
  const weekCompleted = weekSessions.filter(s => s.status === 'completed')

  return {
    totalSessions: sessions.length,
    totalMinutes,
    completedSessions: completed.length,
    completionRate: sessions.length > 0 ? Math.round((completed.length / sessions.length) * 100) : 0,
    avgDuration: completed.length > 0 ? Math.round(totalMinutes / completed.length) : 0,
    peakHour,
    sessionsThisWeek: weekSessions.length,
    minutesThisWeek: weekCompleted.reduce((sum, s) => sum + s.duration_minutes, 0),
  }
}

function generateMoodData(journals: JournalEntry[], completions: Completion[]) {
  const moodScoreMap: Record<string, number> = { great: 5, good: 4, okay: 3, bad: 2, terrible: 1 }
  
  return journals
    .filter(j => j.mood)
    .map(j => {
      const dayCompletions = completions.filter(c => c.completion_date === j.entry_date).length
      return {
        date: j.entry_date,
        mood: j.mood_score || moodScoreMap[j.mood!] || 3,
        moodLabel: j.mood || 'okay',
        habitsCompleted: dayCompletions,
        journalEntry: true,
      }
    })
    .sort((a, b) => a.date.localeCompare(b.date))
}

function calculateMoodTrend(moodData: { date: string; mood: number }[]) {
  if (moodData.length < 7) return 0
  const recent = moodData.slice(-7)
  const older = moodData.slice(-14, -7)
  if (older.length === 0) return 0
  
  const recentAvg = recent.reduce((sum, m) => sum + m.mood, 0) / recent.length
  const olderAvg = older.reduce((sum, m) => sum + m.mood, 0) / older.length
  
  return Math.round((recentAvg - olderAvg) * 10) / 10
}


function generateEnergyFlow(
  completions: Completion[], 
  focusSessions: FocusSession[], 
  journals: JournalEntry[],
  startDate: string
) {
  const hours = Array.from({ length: 24 }, (_, i) => ({
    hour: i,
    habitCompletions: 0,
    focusSessions: 0,
    journalEntries: 0,
    totalActivity: 0,
  }))

  completions.filter(c => c.completion_date >= startDate).forEach(c => {
    const hour = new Date(c.completed_at).getHours()
    hours[hour].habitCompletions++
    hours[hour].totalActivity++
  })

  focusSessions.filter(s => s.status === 'completed').forEach(s => {
    const hour = new Date(s.started_at).getHours()
    hours[hour].focusSessions++
    hours[hour].totalActivity++
  })

  // Journal entries don't have time, assume evening
  journals.forEach(() => {
    hours[21].journalEntries++
    hours[21].totalActivity++
  })

  return hours
}

function generateWeeklyRhythm(
  completions: Completion[], 
  focusSessions: FocusSession[],
  startDate: string
) {
  const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
  const dayStats = days.map((day, i) => ({
    day,
    dayIndex: i,
    completions: 0,
    focusMinutes: 0,
    dayCount: 0,
  }))

  // Count completions by day of week
  completions.filter(c => c.completion_date >= startDate).forEach(c => {
    const dayIndex = new Date(c.completion_date).getDay()
    dayStats[dayIndex].completions++
  })

  // Count focus minutes by day of week
  focusSessions.filter(s => s.status === 'completed').forEach(s => {
    const dayIndex = new Date(s.started_at).getDay()
    dayStats[dayIndex].focusMinutes += s.duration_minutes
  })

  // Count days in range
  const start = new Date(startDate)
  const end = new Date()
  for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
    dayStats[d.getDay()].dayCount++
  }

  // Calculate averages and identify power/recovery days
  const avgCompletions = dayStats.map(d => d.dayCount > 0 ? d.completions / d.dayCount : 0)
  const overallAvg = avgCompletions.reduce((a, b) => a + b, 0) / 7

  return dayStats.map((d, i) => {
    const avgHabits = d.dayCount > 0 ? Math.round((d.completions / d.dayCount) * 10) / 10 : 0
    const completionRate = Math.round((avgCompletions[i] / Math.max(overallAvg, 1)) * 100)
    
    return {
      day: d.day,
      dayIndex: d.dayIndex,
      completionRate: Math.min(completionRate, 150),
      avgHabits,
      focusMinutes: d.dayCount > 0 ? Math.round(d.focusMinutes / d.dayCount) : 0,
      isPowerDay: avgCompletions[i] > overallAvg * 1.2,
      isRecoveryDay: avgCompletions[i] < overallAvg * 0.7,
    }
  })
}

function generateHabitCorrelations(
  habits: Habit[], 
  completions: Completion[],
  startDate: string
) {
  if (habits.length < 2) return []

  // Group completions by date
  const completionsByDate = new Map<string, Set<string>>()
  completions.filter(c => c.completion_date >= startDate).forEach(c => {
    if (!completionsByDate.has(c.completion_date)) {
      completionsByDate.set(c.completion_date, new Set())
    }
    completionsByDate.get(c.completion_date)!.add(c.habit_id)
  })

  // Calculate co-completion rates
  const correlations = habits.map(habit => {
    let coCompletions = 0
    let habitCompletions = 0

    completionsByDate.forEach(habitIds => {
      if (habitIds.has(habit.id)) {
        habitCompletions++
        // Count how many other habits were completed on the same day
        coCompletions += habitIds.size - 1
      }
    })

    const avgCoCompletions = habitCompletions > 0 ? coCompletions / habitCompletions : 0
    const maxPossible = habits.length - 1

    return {
      habitId: habit.id,
      habitName: habit.name,
      habitIcon: habit.icon || '📋',
      coCompletionRate: Math.round((avgCoCompletions / maxPossible) * 100),
      isAnchor: avgCoCompletions > (habits.length - 1) * 0.7,
    }
  })

  return correlations.sort((a, b) => b.coCompletionRate - a.coCompletionRate)
}

function generateMonthlyStats(
  completions: Completion[], 
  habits: Habit[],
  startDate: string
) {
  const totalCompletions = completions.length
  const totalXp = completions.reduce((sum, c) => sum + (c.xp_earned || 0), 0)
  
  // Days in range
  const days = Math.ceil((Date.now() - new Date(startDate).getTime()) / (24 * 60 * 60 * 1000))
  const avgPerDay = days > 0 ? Math.round((totalCompletions / days) * 10) / 10 : 0

  // Perfect days
  const completionsByDate = new Map<string, number>()
  completions.forEach(c => {
    const count = completionsByDate.get(c.completion_date) || 0
    completionsByDate.set(c.completion_date, count + 1)
  })
  
  const habitCount = habits.length || 1
  let perfectDays = 0
  let bestDayCount = 0
  let bestDay = ''
  
  completionsByDate.forEach((count, date) => {
    if (count >= habitCount) perfectDays++
    if (count > bestDayCount) {
      bestDayCount = count
      bestDay = new Date(date).toLocaleDateString('en-US', { weekday: 'short' })
    }
  })

  // Trend (compare first half to second half of month)
  const midDate = new Date(new Date(startDate).getTime() + (days / 2) * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
  const firstHalf = completions.filter(c => c.completion_date < midDate).length
  const secondHalf = completions.filter(c => c.completion_date >= midDate).length
  const completionTrend = firstHalf > 0 ? Math.round(((secondHalf - firstHalf) / firstHalf) * 100) : 0

  return {
    totalCompletions,
    totalXp,
    avgPerDay,
    perfectDays,
    bestDay: bestDay || 'N/A',
    completionTrend,
  }
}


function generateInsights(
  habits: Habit[],
  completions: Completion[],
  streaks: Streak[],
  focusSessions: FocusSession[],
  journals: JournalEntry[],
  weeklyData: { day: string; percentage: number }[],
  categoryBreakdown: { category: string; completionRate: number }[],
  moodData: { mood: number; habitsCompleted: number }[]
) {
  const insights: { id: string; type: string; title: string; message: string; icon: string; color: string; priority: number; actionUrl?: string; actionLabel?: string }[] = []

  // Momentum insight
  const last3Days = weeklyData.slice(-3)
  const isImproving = last3Days.every((d, i) => i === 0 || d.percentage >= last3Days[i - 1].percentage)
  if (isImproving && last3Days[2]?.percentage > 50) {
    insights.push({
      id: 'momentum',
      type: 'momentum',
      title: 'You\'re on a roll!',
      message: `${last3Days.length} days of increasing completion. Ride this wave!`,
      icon: '🚀',
      color: 'green',
      priority: 1,
    })
  }

  // Streak risk insight
  const highStreaks = streaks.filter(s => s.current_streak >= 7)
  const today = new Date().toISOString().split('T')[0]
  highStreaks.forEach(streak => {
    const habit = habits.find(h => h.id === streak.habit_id)
    if (habit && streak.last_completion_date !== today) {
      insights.push({
        id: `streak-risk-${habit.id}`,
        type: 'streak_risk',
        title: 'Streak at risk!',
        message: `Your ${streak.current_streak}-day streak on "${habit.name}" needs attention today.`,
        icon: '⚠️',
        color: 'amber',
        priority: 2,
        actionUrl: '/habits',
        actionLabel: 'Complete now',
      })
    }
  })

  // Best category insight
  if (categoryBreakdown.length > 0) {
    const best = categoryBreakdown[0]
    if (best.completionRate >= 70) {
      insights.push({
        id: 'best-category',
        type: 'consistency',
        title: `${best.category} champion!`,
        message: `You're crushing it in ${best.category} with ${best.completionRate}% completion rate.`,
        icon: '🏆',
        color: 'green',
        priority: 3,
      })
    }
  }

  // Mood-habit correlation
  if (moodData.length >= 7) {
    const highMoodDays = moodData.filter(m => m.mood >= 4)
    const lowMoodDays = moodData.filter(m => m.mood <= 2)
    
    if (highMoodDays.length > 0 && lowMoodDays.length > 0) {
      const highMoodAvgHabits = highMoodDays.reduce((sum, m) => sum + m.habitsCompleted, 0) / highMoodDays.length
      const lowMoodAvgHabits = lowMoodDays.reduce((sum, m) => sum + m.habitsCompleted, 0) / lowMoodDays.length
      
      if (highMoodAvgHabits > lowMoodAvgHabits * 1.3) {
        insights.push({
          id: 'mood-correlation',
          type: 'mood_correlation',
          title: 'Habits boost your mood',
          message: `On good mood days, you complete ${Math.round(highMoodAvgHabits - lowMoodAvgHabits)} more habits. Keep the momentum!`,
          icon: '💭',
          color: 'blue',
          priority: 4,
        })
      }
    }
  }

  // Focus insight
  const completedFocus = focusSessions.filter(s => s.status === 'completed')
  if (completedFocus.length >= 5) {
    const avgDuration = completedFocus.reduce((sum, s) => sum + s.duration_minutes, 0) / completedFocus.length
    if (avgDuration >= 25) {
      insights.push({
        id: 'focus-depth',
        type: 'optimal_time',
        title: 'Deep focus master',
        message: `Your average focus session is ${Math.round(avgDuration)} minutes. You're building serious concentration.`,
        icon: '🎯',
        color: 'purple',
        priority: 5,
      })
    }
  }

  // Recovery insight (if completion dropped significantly)
  const weekAvg = weeklyData.reduce((sum, d) => sum + d.percentage, 0) / 7
  const yesterday = weeklyData[weeklyData.length - 2]
  if (yesterday && yesterday.percentage < weekAvg * 0.5 && weekAvg > 50) {
    insights.push({
      id: 'recovery',
      type: 'recovery',
      title: 'Rest is progress too',
      message: 'Yesterday was lighter than usual. Sometimes we need recovery days. Today is a fresh start!',
      icon: '🌿',
      color: 'green',
      priority: 6,
    })
  }

  return insights.sort((a, b) => a.priority - b.priority).slice(0, 5)
}

function generateStreakPredictions(
  habits: Habit[],
  streaks: Streak[],
  completions: Completion[],
  weeklyRhythm: { day: string; dayIndex: number; isRecoveryDay: boolean }[]
) {
  const today = new Date()
  const todayDayIndex = today.getDay()
  const tomorrow = new Date(today.getTime() + 24 * 60 * 60 * 1000)
  const tomorrowDayIndex = tomorrow.getDay()
  const isTomorrowRecovery = weeklyRhythm.find(d => d.dayIndex === tomorrowDayIndex)?.isRecoveryDay || false

  return streaks
    .filter(s => s.current_streak >= 3)
    .map(streak => {
      const habit = habits.find(h => h.id === streak.habit_id)
      if (!habit) return null

      // Calculate break probability based on factors
      let breakProbability = 10 // Base probability

      // Factor 1: Tomorrow is a recovery day
      if (isTomorrowRecovery) breakProbability += 20

      // Factor 2: Streak length (longer streaks are harder to maintain)
      if (streak.current_streak > 30) breakProbability += 10
      if (streak.current_streak > 100) breakProbability += 10

      // Factor 3: Recent completion pattern
      const recentCompletions = completions.filter(c => 
        c.habit_id === habit.id && 
        new Date(c.completion_date) >= new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000)
      )
      if (recentCompletions.length < 5) breakProbability += 15

      // Cap at 90%
      breakProbability = Math.min(breakProbability, 90)

      const riskFactors: string[] = []
      if (isTomorrowRecovery) riskFactors.push('Tomorrow is typically a low-activity day')
      if (streak.current_streak > 30) riskFactors.push('Long streaks require extra vigilance')
      if (recentCompletions.length < 5) riskFactors.push('Completion rate dropped recently')

      return {
        habitId: habit.id,
        habitName: habit.name,
        currentStreak: streak.current_streak,
        breakProbability,
        riskLevel: breakProbability > 50 ? 'high' : breakProbability > 30 ? 'medium' : 'low' as const,
        riskFactors,
      }
    })
    .filter(Boolean)
    .sort((a, b) => (b?.breakProbability || 0) - (a?.breakProbability || 0))
    .slice(0, 5) as { habitId: string; habitName: string; currentStreak: number; breakProbability: number; riskLevel: 'low' | 'medium' | 'high'; riskFactors: string[] }[]
}

function calculateScores(
  weeklyData: { percentage: number }[],
  focusStats: { completionRate: number; avgDuration: number },
  moodData: { mood: number }[],
  streaks: Streak[],
  completions: Completion[],
  habits: Habit[]
) {
  // Consistency Score (0-100)
  const weekAvg = weeklyData.reduce((sum, d) => sum + d.percentage, 0) / 7
  const streakBonus = Math.min(30, streaks.reduce((sum, s) => sum + Math.min(s.current_streak, 10), 0))
  const consistencyScore = Math.min(100, Math.round(weekAvg * 0.7 + streakBonus))

  // Focus Score (0-100)
  const focusScore = Math.min(100, Math.round(
    focusStats.completionRate * 0.5 + 
    Math.min(50, focusStats.avgDuration * 2)
  ))

  // Wellness Score (0-100) - based on mood and journaling
  const avgMood = moodData.length > 0 
    ? moodData.reduce((sum, m) => sum + m.mood, 0) / moodData.length 
    : 3
  const journalBonus = Math.min(20, moodData.length * 2)
  const wellnessScore = Math.min(100, Math.round(avgMood * 16 + journalBonus))

  // Growth Velocity (-100 to +100)
  const thisWeekCompletions = weeklyData.slice(-7).reduce((sum, d) => sum + d.percentage, 0)
  const lastWeekCompletions = weeklyData.slice(0, 7).reduce((sum, d) => sum + d.percentage, 0)
  const growthVelocity = lastWeekCompletions > 0 
    ? Math.round(((thisWeekCompletions - lastWeekCompletions) / lastWeekCompletions) * 100)
    : 0

  return {
    consistencyScore,
    focusScore,
    wellnessScore,
    growthVelocity: Math.max(-100, Math.min(100, growthVelocity)),
  }
}
