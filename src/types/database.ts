/**
 * Database Types
 * Following HABITS_FEATURE_SPECIFICATION.md
 * Updated for Database v2 Schema
 * 
 * V2 Table Mapping:
 * - profiles → user + user_profile + user_setting
 * - habits → habit
 * - habit_logs → habit_completion
 * - focus_sessions → focus_session
 * - journal_entries / daily_journal → journal_entry
 * - notifications → notification
 */

// ============================================
// ENUMS
// ============================================

export type HabitCategory = 
  | 'morning' | 'afternoon' | 'evening' | 'night'
  | 'health' | 'fitness' | 'work' | 'learning'
  | 'mindfulness' | 'social' | 'finance' | 'creative' | 'general'
export type HabitType = 'boolean' | 'numeric'
export type HabitFrequency = 'daily' | 'weekdays' | 'weekends' | 'custom'
export type CompletionSource = 'manual' | 'focus_timer' | 'auto' | 'api'
export type Mood = 'happy' | 'neutral' | 'sad' | 'stressed'
export type FocusSessionStatus = 'active' | 'completed' | 'abandoned' | 'paused'
// ============================================
// PROFILE (V2: Split into user + user_profile + user_setting)
// ============================================

export interface Profile {
  id: string
  email: string
  username?: string
  display_name?: string
  full_name?: string
  avatar_url?: string
  bio?: string
  timezone?: string
  social_links?: {
    twitter?: string
    instagram?: string
    linkedin?: string
    github?: string
  }
  profile_theme?: string
  pinned_habits?: string[]
  created_at: string
  updated_at: string
}

// V2: User table (links to Supabase Auth)
export interface User {
  id: string
  email: string
  is_banned: boolean
  created_at: string
  updated_at: string
}

// V2: User Profile table
// V2: User Setting table
export interface ProfileStats {
  user_id: string
  display_name?: string
  username?: string
  avatar_url?: string
  member_since: string
  current_streak: number
  longest_streak: number
  perfect_days: number
  total_habits: number
  total_completions: number
  badges_earned: number
}

export interface ActivityHeatmapEntry {
  date: string
  habits_completed: number
  total_habits: number
  perfect_day: boolean
}

// ============================================
// HABITS (V2: habit table)
// ============================================

export interface Habit {
  id: string
  user_id: string
  
  // Basic
  name: string
  description?: string
  category: HabitCategory
  type: HabitType
  target_value?: number
  target_unit?: string
  is_active: boolean
  
  // Tags
  tags?: string[]
  
  // Scheduling
  frequency: HabitFrequency
  days_of_week: number[]
  
  // Time window (custom start/end time)
  start_time?: string  // TIME format HH:MM
  end_time?: string    // TIME format HH:MM
  reminder_time?: string // TIME format HH:MM
  
  // Habit duration (for challenges)
  start_date?: string  // DATE format
  end_date?: string    // DATE format
  
  // Streaks (V2: moved to habit_streak table, kept for backward compat)
  current_streak: number
  longest_streak: number
  last_completed_date?: string
  
  // Organization
  color?: string
  icon?: string
  sort_order: number
  
  // Focus Timer (auto-set start_time/end_time based on min_focus_minutes)
  requires_focus: boolean
  min_focus_minutes: number
  
  // Denormalized Stats
  total_completions: number
  
  // Soft Delete
  is_deleted: boolean
  deleted_at?: string
  
  // Timestamps
  created_at: string
  updated_at: string
}

export interface HabitWithStatus extends Habit {
  completed_today: boolean
  current_value?: number
  notes?: string
  today_log?: HabitLog
}

// ============================================
// HABIT LOGS (V2: habit_completion table)
// ============================================

export interface HabitLog {
  id: string
  user_id: string
  habit_id: string
  
  // Basic
  date: string
  completed: boolean
  value?: number
  
  // Completion Details
  completed_at?: string
  completion_source: CompletionSource
  
  // Notes
  notes?: string
  mood?: Mood
  
  // Focus Session
  focus_session_id?: string
  time_spent?: number
  
  // Device
  device_type?: string
  timezone?: string
  
  // Timestamps
  created_at: string
  updated_at: string
}

// V2: Habit Completion (immutable)
// ============================================
// HABIT REMINDERS
// ============================================

// V2: Habit Streak (cached streak data per habit)
export interface HabitStreak {
  id: string
  user_id: string
  habit_id: string
  current_streak: number
  longest_streak: number
  last_completed_date?: string
  created_at: string
  updated_at: string
}

// ============================================
// ANALYTICS
// ============================================

export interface HabitAnalytics {
  period: 'daily' | 'weekly' | 'monthly' | 'yearly'
  start_date: string
  end_date: string
  total_habits: number
  total_completions: number
  total_scheduled: number
  completion_rate: number
  current_streak: number
  longest_streak: number
  by_day_of_week: { day: number; count: number }[]
  daily_completions: { date: string; completed: number; total: number }[]
}

// ============================================
// API RESPONSE TYPES
// ============================================

export interface CompleteHabitResult {
  success: boolean
  completed: boolean
  new_streak: number
  log_id: string
  already_completed?: boolean // True if habit was already completed today (idempotent response)
}


// ============================================
// JOURNAL
// ============================================

export type JournalMood = 'great' | 'good' | 'okay' | 'bad' | 'terrible'

export interface JournalEntry {
  id: string
  user_id: string
  date: string
  
  // Mood tracking
  mood?: JournalMood
  energy_level?: number // 1-5
  
  // Journal content
  reflection?: string
  gratitude?: string
  wins?: string
  challenges?: string
  tomorrow_goals?: string
  
  // Metadata
  word_count: number
  is_private: boolean
  
  // Timestamps
  created_at: string
  updated_at: string
}

export interface JournalStats {
  total_entries: number
  current_streak: number
  longest_streak: number
  total_words: number
  mood_distribution: Record<JournalMood, number>
  entries_this_month: number
}


// ============================================
// V2: FOCUS SESSION
// ============================================

export interface FocusSession {
  id: string
  user_id: string
  type: 'focus' | 'short_break' | 'long_break'
  duration_minutes: number
  started_at: string
  ended_at?: string
  status: FocusSessionStatus
  habit_id?: string
  notes?: string
  created_at: string
  updated_at: string
}

// ============================================
// V2: NOTIFICATION
// ============================================

export interface Notification {
  id: string
  user_id: string
  type: string
  title: string
  body?: string
  data?: Record<string, unknown>
  is_read: boolean
  read_at?: string
  created_at: string
}
