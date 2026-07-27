/**
 * API Types
 * Following HABITOS_MASTER_ARCHITECTURE.md - Section 11.3 API Contracts
 */

// ============================================
// COMMON RESPONSE TYPES
// ============================================

export interface ApiResponse<T> {
  success: boolean
  data?: T
  error?: string
  message?: string
}

export interface ApiError {
  code: string
  message: string
  details?: Record<string, unknown>
}

export interface PaginatedResponse<T> {
  data: T[]
  pagination: {
    total: number
    page: number
    pageSize: number
    totalPages: number
    hasMore: boolean
  }
}

// ============================================
// AUTH TYPES
// ============================================

export interface LoginRequest {
  email: string
  password: string
}

export interface SignupRequest {
  email: string
  password: string
  fullName: string
}

/**
 * The authenticated user as the client sees it.
 *
 * Canonical shape: the API routes, the api client, and AuthProvider all use this
 * one definition so they cannot drift apart.
 */
export interface AuthUser {
  id: string
  email: string
  fullName: string | null
  avatarUrl: string | null
  plan: 'free' | 'pro' | 'premium'
  isAdmin: boolean
  isBanned: boolean
  emailVerified: boolean
  createdAt: string
}

/**
 * Login and signup return the user and nothing else.
 *
 * There is no token in the body: the session is an httpOnly cookie set on the
 * response, so it is unreadable from JavaScript and there is nothing to persist
 * client-side. Sessions are opaque and server-side, so there is no refresh token
 * either; the cookie's expiry slides forward as it is used.
 */
export interface LoginResponse {
  user: AuthUser
}

// ============================================
// HABIT TYPES
// ============================================

export type HabitCategory = 
  | 'morning' | 'afternoon' | 'evening' | 'night'
  | 'health' | 'fitness' | 'work' | 'learning'
  | 'mindfulness' | 'social' | 'finance' | 'creative' | 'general'
export type HabitType = 'boolean' | 'numeric'
export type HabitFrequency = 'daily' | 'weekdays' | 'weekends' | 'custom'
export type CompletionSource = 'manual' | 'focus_timer' | 'auto' | 'api'
export type Mood = 'happy' | 'neutral' | 'sad' | 'stressed'

export interface CreateHabitRequest {
  name: string
  description?: string
  category?: HabitCategory
  type?: HabitType
  target_value?: number
  target_unit?: string
  xp_reward?: number
  frequency?: HabitFrequency
  days_of_week?: number[]
  // Time window
  start_time?: string  // HH:MM format
  end_time?: string    // HH:MM format
  reminder_time?: string // HH:MM format
  // Habit duration
  start_date?: string  // YYYY-MM-DD format
  end_date?: string    // YYYY-MM-DD format
  tags?: string[]
  color?: string
  icon?: string
}

export interface UpdateHabitRequest {
  name?: string
  description?: string
  category?: HabitCategory
  target_value?: number
  target_unit?: string
  xp_reward?: number
  frequency?: HabitFrequency
  days_of_week?: number[]
  // Time window
  start_time?: string | null
  end_time?: string | null
  reminder_time?: string | null
  // Habit duration
  start_date?: string | null
  end_date?: string | null
  tags?: string[]
  color?: string | null
  icon?: string | null
  is_active?: boolean
  sort_order?: number
}

export interface HabitResponse {
  id: string
  user_id: string
  name: string
  description: string | null
  category: HabitCategory
  type: HabitType
  target_value: number | null
  target_unit: string | null
  is_active: boolean
  frequency: HabitFrequency
  days_of_week: number[]
  // Time window
  start_time: string | null
  end_time: string | null
  reminder_time: string | null
  // Habit duration
  start_date: string | null
  end_date: string | null
  xp_reward: number
  current_streak: number
  longest_streak: number
  last_completed_date: string | null
  tags: string[] | null
  color: string | null
  icon: string | null
  sort_order: number
  requires_focus: boolean
  min_focus_minutes: number
  focus_coins_reward: number
  total_completions: number
  total_xp_earned: number
  is_deleted: boolean
  created_at: string
  updated_at: string
  // Today's status (from getWithTodayStatus)
  completed_today?: boolean
  current_value?: number | null
  notes?: string | null
}

export interface CompleteHabitRequest {
  value?: number
  notes?: string
  mood?: Mood
  source?: CompletionSource
}

export interface CompleteHabitResponse {
  success: boolean
  completed: boolean
  xp_earned: number
  coins_earned: number
  streak_bonus: number
  new_streak: number
  log_id: string
}

export interface HabitLogResponse {
  id: string
  habit_id: string
  user_id: string
  date: string
  completed: boolean
  value: number | null
  notes: string | null
  completed_at: string | null
  completion_source: CompletionSource
  xp_earned: number
  streak_bonus: number
  coins_earned: number
  mood: Mood | null
  created_at: string
  updated_at: string
}

// ============================================
// REWARDS TYPES
// ============================================

export interface UserRewardsResponse {
  userId: string
  xp: number
  totalXp: number
  coins: number
  gems: number
  level: number
  title: string
  nextLevelXp: number
  progress: number
  globalStreak: number
  perfectDayStreak: number
  currentStreak: number
  longestStreak: number
  perfectDays: number
  achievementPoints: number
  currentTheme: string
  currentAvatar: string
  unlockedThemes: string[]
  unlockedAvatars: string[]
  version: number
}

export interface ClaimRewardRequest {
  rewardId: string
}

export interface ClaimRewardResponse {
  success: boolean
  xpGained: number
  coinsGained: number
  newLevel?: number
  badgeUnlocked?: string
}

// ============================================
// LEVEL & ACHIEVEMENT TYPES
// ============================================

import type { 
  AchievementCategory, 
  AchievementTier, 
  BadgeRarity, 
  BadgeCategory,
  LevelTitle 
} from './database'

export interface LevelProgressResponse {
  level: number
  title: LevelTitle
  currentXp: number
  nextLevelXp: number
  progress: number
  totalXp: number
}

export interface LevelUpResponse {
  newLevel: number
  newTitle: LevelTitle
  coinsEarned: number
  unlocks: {
    type: 'theme' | 'avatar' | 'feature' | 'badge'
    value: string
  }[]
  badgeEarned?: BadgeResponse
}

export interface AchievementResponse {
  id: string
  name: string
  description: string | null
  icon: string
  category: AchievementCategory
  tier: AchievementTier
  requirement_type: string
  requirement_value: number
  xp_reward: number
  coin_reward: number
  ap_reward: number
  is_hidden: boolean
  // User progress
  current_progress?: number
  is_completed?: boolean
  completed_at?: string
}

export interface BadgeResponse {
  id: string
  name: string
  description: string | null
  icon: string
  rarity: BadgeRarity
  category: BadgeCategory
  xp_reward: number
  coin_reward: number
  ap_reward: number
  is_time_limited: boolean
  // User data
  is_earned?: boolean
  is_featured?: boolean
  display_order?: number
  earned_at?: string
}

export interface StreakMilestoneResponse {
  milestone_days: number
  milestone_type: 'global' | 'perfect_day' | 'habit'
  xp_reward: number
  coin_reward: number
  is_claimed: boolean
  achieved_at?: string
}

export interface ClaimLevelRewardRequest {
  level: number
}

export interface ClaimLevelRewardResponse {
  success: boolean
  coins_claimed: number
  unlocks: {
    type: string
    value: string
  }[]
}

export interface SetFeaturedBadgesRequest {
  badge_ids: string[] // Max 3
}

export interface CheckAchievementsResponse {
  new_achievements: AchievementResponse[]
  new_badges: BadgeResponse[]
  xp_earned: number
  coins_earned: number
  ap_earned: number
}

// ============================================
// PROFILE TYPES
// ============================================

export interface UpdateProfileRequest {
  username?: string
  display_name?: string
  fullName?: string
  bio?: string
  avatarUrl?: string
  timezone?: string
  social_links?: {
    twitter?: string
    instagram?: string
    linkedin?: string
    github?: string
  }
  privacy_level?: 'public' | 'friends' | 'private'
  show_on_leaderboard?: boolean
  profile_theme?: string
  pinned_habits?: string[]
}

export interface ProfileResponse {
  id: string
  email: string
  username: string | null
  display_name: string | null
  fullName: string | null
  bio: string | null
  avatarUrl: string | null
  avatar_url: string | null
  timezone: string | null
  social_links: {
    twitter?: string
    instagram?: string
    linkedin?: string
    github?: string
  } | null
  avatar_config?: {
    style: string
    seed: string
  } | null
  privacy_level: 'public' | 'friends' | 'private'
  show_on_leaderboard: boolean
  profile_theme: string | null
  pinned_habits: string[] | null
  plan: 'free' | 'pro' | 'premium'
  createdAt: string
  created_at: string
  updatedAt: string
}

export interface ProfileStatsResponse {
  total_xp: number
  coins: number
  level: number
  current_streak: number
  longest_streak: number
  perfect_days: number
  total_habits: number
  total_completions: number
  badges_earned: number
  member_since: string
  completion_rate: number
}

export interface ActivityHeatmapResponse {
  data: Array<{
    date: string
    habits_completed: number
    total_habits: number
    xp_earned: number
    perfect_day: boolean
    level: 0 | 1 | 2 | 3 | 4
  }>
  total_days: number
  perfect_days: number
  current_streak: number
}

export interface ProfileShareResponse {
  share_code: string
  share_url: string
  expires_at: string
}

// ============================================
// PLAN TYPES
// ============================================

export interface PlanCheckResponse {
  allowed: boolean
  plan: 'free' | 'pro' | 'premium'
  reason?: string
  upgradeRequired?: boolean
}

export interface PlanLimitsResponse {
  habits: number | 'unlimited'
  projects: number | 'unlimited'
  analytics: 'basic' | 'advanced' | 'full'
  export: 'none' | 'csv' | 'all'
  support: 'community' | 'email' | 'priority'
}


// ============================================
// JOURNAL TYPES
// ============================================

import type { JournalMood, JournalStats } from './database'

export interface CreateJournalRequest {
  date: string
  mood?: JournalMood
  energy_level?: number
  reflection?: string
  gratitude?: string
  wins?: string
  challenges?: string
  tomorrow_goals?: string
}

export interface UpdateJournalRequest {
  mood?: JournalMood
  energy_level?: number
  reflection?: string
  gratitude?: string
  wins?: string
  challenges?: string
  tomorrow_goals?: string
}

export interface JournalResponse {
  id: string
  user_id: string
  date: string
  mood: JournalMood | null
  energy_level: number | null
  reflection: string | null
  gratitude: string | null
  wins: string | null
  challenges: string | null
  tomorrow_goals: string | null
  word_count: number
  is_private: boolean
  created_at: string
  updated_at: string
}

export interface JournalStatsResponse extends JournalStats {
  habits_completed_today: number
  habits_total_today: number
}
