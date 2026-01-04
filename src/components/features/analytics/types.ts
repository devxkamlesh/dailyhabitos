// Analytics Types - Ultra Advanced System

// ============================================
// Core Data Types
// ============================================

export interface WeeklyDataPoint {
  day: string
  date: string
  completed: number
  total: number
  xpEarned: number
  percentage: number
}

export interface HeatmapDay {
  date: string
  completionRate: number
  habitsCompleted: number
  habitsTotal: number
  isPerfect: boolean
  mood?: number
}

export interface CategoryStat {
  category: string
  count: number
  completionRate: number
  totalCompletions: number
  avgStreak: number
}

export interface FocusStats {
  totalSessions: number
  totalMinutes: number
  completedSessions: number
  completionRate: number
  avgDuration: number
  peakHour: number
  sessionsThisWeek: number
  minutesThisWeek: number
}

export interface MoodDataPoint {
  date: string
  mood: number
  moodLabel: string
  habitsCompleted: number
  journalEntry: boolean
}

export interface HabitCorrelation {
  habitId: string
  habitName: string
  habitIcon: string
  coCompletionRate: number
  isAnchor: boolean
}

export interface EnergyHour {
  hour: number
  habitCompletions: number
  focusSessions: number
  journalEntries: number
  totalActivity: number
}

export interface DayOfWeekStat {
  day: string
  dayIndex: number
  completionRate: number
  avgHabits: number
  focusMinutes: number
  isPowerDay: boolean
  isRecoveryDay: boolean
}

export interface TrendDataPoint {
  label: string
  totalHabits: number
  completed: number
  completionRate: number
  xpEarned: number
  hasMilestone?: boolean
}

// ============================================
// Insight Types
// ============================================

export type InsightType = 
  | 'streak_risk'
  | 'momentum'
  | 'burnout'
  | 'habit_pairing'
  | 'optimal_time'
  | 'mood_correlation'
  | 'consistency'
  | 'milestone'
  | 'recovery'

export interface Insight {
  id: string
  type: InsightType
  title: string
  message: string
  icon: string
  color: 'green' | 'amber' | 'red' | 'blue' | 'purple'
  priority: number
  data?: Record<string, unknown>
  actionUrl?: string
  actionLabel?: string
}

export interface StreakPrediction {
  habitId: string
  habitName: string
  currentStreak: number
  breakProbability: number
  riskLevel: 'low' | 'medium' | 'high'
  riskFactors: string[]
}

// ============================================
// Main Analytics Data
// ============================================

export interface AnalyticsData {
  // Overview
  totalHabits: number
  activeHabits: number
  completionRate: number
  currentStreak: number
  longestStreak: number
  
  // Weekly
  weeklyData: WeeklyDataPoint[]
  weeklyTrend: number
  
  // Categories
  categoryBreakdown: CategoryStat[]
  
  // Plan & Rewards
  plan: string
  rewards: {
    xp: number
    totalXp: number
    level: number
    coins: number
  }
  
  // Monthly
  monthlyStats: {
    totalCompletions: number
    totalXp: number
    avgPerDay: number
    perfectDays: number
    bestDay: string
    completionTrend: number
  }
}

export interface AdvancedAnalyticsData extends AnalyticsData {
  // Heatmap (52 weeks)
  heatmapData: HeatmapDay[]
  
  // Trend Chart
  trendData: TrendDataPoint[]
  
  // Focus
  focusStats: FocusStats
  
  // Mood Journey
  moodData: MoodDataPoint[]
  moodAverage: number
  moodTrend: number
  
  // Habit Correlations
  habitCorrelations: HabitCorrelation[]
  anchorHabit?: { name: string; impact: number }
  
  // Energy Flow
  energyFlow: EnergyHour[]
  peakEnergyHours: number[]
  
  // Weekly Rhythm
  weeklyRhythm: DayOfWeekStat[]
  powerDays: string[]
  recoveryDays: string[]
  
  // Insights
  insights: Insight[]
  streakPredictions: StreakPrediction[]
  
  // Scores
  consistencyScore: number
  focusScore: number
  wellnessScore: number
  growthVelocity: number
}

// ============================================
// Chart Config
// ============================================

export const CATEGORY_CONFIG: Record<string, { icon: string; color: string; bg: string }> = {
  morning: { icon: '🌅', color: 'text-orange-500', bg: 'bg-orange-500' },
  afternoon: { icon: '☀️', color: 'text-yellow-500', bg: 'bg-yellow-500' },
  evening: { icon: '🌆', color: 'text-pink-500', bg: 'bg-pink-500' },
  night: { icon: '🌙', color: 'text-indigo-500', bg: 'bg-indigo-500' },
  health: { icon: '💚', color: 'text-green-500', bg: 'bg-green-500' },
  fitness: { icon: '💪', color: 'text-red-500', bg: 'bg-red-500' },
  work: { icon: '💼', color: 'text-blue-500', bg: 'bg-blue-500' },
  learning: { icon: '📚', color: 'text-amber-500', bg: 'bg-amber-500' },
  mindfulness: { icon: '🧘', color: 'text-cyan-500', bg: 'bg-cyan-500' },
  social: { icon: '👥', color: 'text-pink-500', bg: 'bg-pink-500' },
  finance: { icon: '💰', color: 'text-emerald-500', bg: 'bg-emerald-500' },
  creative: { icon: '🎨', color: 'text-purple-500', bg: 'bg-purple-500' },
  general: { icon: '📌', color: 'text-gray-500', bg: 'bg-gray-500' },
}

export const MOOD_CONFIG: Record<string, { emoji: string; label: string; color: string }> = {
  great: { emoji: '😄', label: 'Great', color: 'text-green-500' },
  good: { emoji: '🙂', label: 'Good', color: 'text-emerald-500' },
  okay: { emoji: '😐', label: 'Okay', color: 'text-amber-500' },
  bad: { emoji: '😔', label: 'Bad', color: 'text-orange-500' },
  terrible: { emoji: '😢', label: 'Terrible', color: 'text-red-500' },
}

export const MOOD_SCORE_MAP: Record<string, number> = {
  great: 5,
  good: 4,
  okay: 3,
  bad: 2,
  terrible: 1,
}

export const INSIGHT_CONFIG: Record<InsightType, { icon: string; defaultColor: Insight['color'] }> = {
  streak_risk: { icon: '⚠️', defaultColor: 'amber' },
  momentum: { icon: '🚀', defaultColor: 'green' },
  burnout: { icon: '🔋', defaultColor: 'red' },
  habit_pairing: { icon: '🔗', defaultColor: 'blue' },
  optimal_time: { icon: '⏰', defaultColor: 'purple' },
  mood_correlation: { icon: '💭', defaultColor: 'blue' },
  consistency: { icon: '📊', defaultColor: 'green' },
  milestone: { icon: '🏆', defaultColor: 'amber' },
  recovery: { icon: '🌿', defaultColor: 'green' },
}
