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

// ============================================
// AUTH TYPES
// ============================================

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
  isAdmin: boolean
  isBanned: boolean
  emailVerified: boolean
  createdAt: string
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
  current_streak: number
  longest_streak: number
  last_completed_date: string | null
  tags: string[] | null
  color: string | null
  icon: string | null
  sort_order: number
  requires_focus: boolean
  min_focus_minutes: number
  total_completions: number
  is_deleted: boolean
  created_at: string
  updated_at: string
  // Today's status (from getWithTodayStatus)
  completed_today?: boolean
  current_value?: number | null
  notes?: string | null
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
  mood: Mood | null
  created_at: string
  updated_at: string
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
  profile_theme: string | null
  pinned_habits: string[] | null
  createdAt: string
  created_at: string
  updatedAt: string
}

export interface ActivityHeatmapResponse {
  data: Array<{
    date: string
    habits_completed: number
    total_habits: number
    perfect_day: boolean
    level: 0 | 1 | 2 | 3 | 4
  }>
  total_days: number
  perfect_days: number
  current_streak: number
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
