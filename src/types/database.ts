/**
 * Database Types
 * Following HABITS_FEATURE_SPECIFICATION.md
 * Updated for Database v2 Schema
 * 
 * V2 Table Mapping:
 * - profiles → user + user_profile + user_setting
 * - user_rewards → reward_balance (no streak fields)
 * - habits → habit
 * - habit_logs → habit_completion
 * - focus_sessions → focus_session
 * - journal_entries / daily_journal → journal_entry
 * - user_plans → user_subscription + subscription_plan
 * - orders → payment_order
 * - notifications → notification
 * - badges → achievement_definition
 * - user_badges → user_achievement
 * - friends → friendship
 * - friend_requests → friendship (status='pending')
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
export type PlanType = 'free' | 'pro' | 'premium'
export type FocusSessionStatus = 'active' | 'completed' | 'abandoned' | 'paused'
export type FriendshipStatus = 'pending' | 'accepted' | 'rejected' | 'blocked'
export type SubscriptionStatus = 'active' | 'cancelled' | 'expired' | 'trial'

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
  plan: PlanType
  timezone?: string
  social_links?: {
    twitter?: string
    instagram?: string
    linkedin?: string
    github?: string
  }
  privacy_level: 'public' | 'friends' | 'private'
  show_on_leaderboard: boolean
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
export interface UserProfile {
  id: string
  user_id: string
  display_name: string
  bio?: string
  avatar_url?: string
  avatar_config?: Record<string, unknown>
  timezone: string
  is_public: boolean
  created_at: string
  updated_at: string
}

// V2: User Setting table
export interface UserSetting {
  id: string
  user_id: string
  theme: 'light' | 'dark' | 'system'
  language: string
  notifications_enabled: boolean
  email_notifications: boolean
  sound_enabled: boolean
  focus_settings: {
    focus_duration: number
    short_break: number
    long_break: number
  }
  created_at: string
  updated_at: string
}

export interface ProfileStats {
  user_id: string
  display_name?: string
  username?: string
  avatar_url?: string
  member_since: string
  total_xp: number
  coins: number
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
  xp_earned: number
  perfect_day: boolean
}

export interface ProfileShare {
  id: string
  user_id: string
  share_code: string
  share_type: 'stats' | 'achievement' | 'streak'
  metadata: Record<string, unknown>
  views: number
  expires_at?: string
  created_at: string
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
  
  // Rewards
  xp_reward: number
  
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
  total_xp_earned: number
  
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
  
  // XP
  xp_earned: number
  streak_bonus: number
  coins_earned: number
  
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
export interface HabitCompletion {
  id: string
  user_id: string
  habit_id: string
  completion_date: string
  value?: number
  notes?: string
  source: CompletionSource
  focus_session_id?: string
  xp_earned: number
  coins_earned: number
  streak_bonus: number
  completed_at: string
}

// ============================================
// STREAK FREEZES
// ============================================

export interface StreakFreeze {
  id: string
  user_id: string
  habit_id: string
  freeze_date: string
  coins_spent: number
  streak_protected: number
  is_auto: boolean
  created_at: string
}

// ============================================
// HABIT REMINDERS
// ============================================

export interface HabitReminder {
  id: string
  user_id: string
  habit_id: string
  reminder_time: string
  reminder_days: number[]
  notification_type: 'push' | 'email' | 'both'
  custom_message?: string
  is_enabled: boolean
  created_at: string
  updated_at: string
}

// ============================================
// USER REWARDS (V2: reward_balance - no streak fields)
// ============================================

export interface UserRewards {
  id: string
  user_id: string
  xp: number
  total_xp: number
  coins: number
  gems: number
  level: number
  title: LevelTitle
  // V2: Streak fields moved to habit_streak table
  global_streak: number
  perfect_day_streak: number
  current_streak: number
  longest_streak: number
  perfect_days: number
  last_activity_date?: string
  streak_freeze_count: number
  achievement_points: number
  current_theme: string
  current_avatar: string
  unlocked_themes: string[]
  unlocked_avatars: string[]
  version: number
  created_at: string
  updated_at: string
}

// V2: Reward Balance (single source of truth for currency)
export interface RewardBalance {
  id: string
  user_id: string
  xp: number
  total_xp: number
  coins: number
  gems: number
  level: number
  created_at: string
  updated_at: string
}

// V2: Reward Transaction (immutable ledger)
export interface RewardTransaction {
  id: string
  user_id: string
  currency: 'xp' | 'coins' | 'gems'
  amount: number
  balance_after: number
  source_type: string
  source_id?: string
  description?: string
  created_at: string
}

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

// V2: Streak Freeze
export interface StreakFreezeV2 {
  id: string
  user_id: string
  habit_id: string
  freeze_date: string
  coins_spent: number
  streak_protected: number
  is_auto: boolean
  created_at: string
}

// Level titles based on level range
export type LevelTitle = 'Beginner' | 'Apprentice' | 'Practitioner' | 'Expert' | 'Master' | 'Grandmaster' | 'Legend'

// ============================================
// ACHIEVEMENTS (V2: achievement_definition + user_achievement)
// ============================================

export type AchievementCategory = 'consistency' | 'milestones' | 'focus' | 'wellness' | 'explorer' | 'special'
export type AchievementTier = 'bronze' | 'silver' | 'gold' | 'platinum'

export interface Achievement {
  id: string
  name: string
  description?: string
  icon: string
  category: AchievementCategory
  tier: AchievementTier
  requirement_type: string
  requirement_value: number
  requirement_category?: string
  xp_reward: number
  coin_reward: number
  ap_reward: number
  is_hidden: boolean
  sort_order: number
  created_at: string
}

// V2: Achievement Definition
export interface AchievementDefinition {
  id: string
  key: string
  name: string
  description?: string
  icon?: string
  category: string
  criteria: Record<string, unknown>
  xp_reward: number
  coin_reward: number
  is_hidden: boolean
  is_active: boolean
  sort_order: number
  created_at: string
}

export interface UserAchievement {
  id: string
  user_id: string
  achievement_id: string
  current_progress: number
  is_completed: boolean
  started_at: string
  completed_at?: string
  achievement?: Achievement
}

// V2: User Achievement (immutable)
export interface UserAchievementV2 {
  id: string
  user_id: string
  achievement_key: string
  earned_at: string
  achievement?: AchievementDefinition
}

// ============================================
// BADGES (Enhanced)
// ============================================

export type BadgeRarity = 'common' | 'rare' | 'epic' | 'legendary'
export type BadgeCategory = 'streak' | 'level' | 'category_mastery' | 'special' | 'event' | 'social'

export interface Badge {
  id: string
  name: string
  description?: string
  icon: string
  rarity: BadgeRarity
  category: BadgeCategory
  requirement_type: string
  requirement_value: number
  requirement_category?: string
  xp_reward: number
  coin_reward: number
  ap_reward: number
  is_time_limited: boolean
  available_from?: string
  available_until?: string
  sort_order: number
  created_at: string
}

export interface UserBadge {
  id: string
  user_id: string
  badge_id: string
  is_featured: boolean
  display_order: number
  earned_at: string
  badge?: Badge
}

// ============================================
// STREAK MILESTONES
// ============================================

export type MilestoneType = 'global' | 'perfect_day' | 'habit'

export interface StreakMilestone {
  id: string
  user_id: string
  milestone_days: number
  milestone_type: MilestoneType
  habit_id?: string
  xp_claimed: number
  coins_claimed: number
  achieved_at: string
}

// ============================================
// LEVEL REWARDS
// ============================================

export interface LevelReward {
  id: string
  level: number
  coin_reward: number
  streak_freeze_reward: number
  badge_id?: string
  unlock_type?: 'theme' | 'avatar' | 'feature' | 'badge'
  unlock_value?: string
  created_at: string
}

export interface UserLevelClaim {
  id: string
  user_id: string
  level: number
  coins_claimed: number
  streak_freezes_claimed: number
  claimed_at: string
}

// ============================================
// ORDERS
// ============================================

export interface Order {
  id: string
  user_id: string
  package_id: string
  amount: number
  status: 'pending' | 'completed' | 'failed' | 'refunded'
  created_at: string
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
  total_xp: number
  by_day_of_week: { day: number; count: number }[]
  daily_completions: { date: string; completed: number; total: number }[]
}

// ============================================
// API RESPONSE TYPES
// ============================================

export interface CompleteHabitResult {
  success: boolean
  completed: boolean
  xp_earned: number
  coins_earned: number
  streak_bonus: number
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
// SHOP
// ============================================

export type ShopCategory = 'power_ups' | 'avatars' | 'frames' | 'icons' | 'sounds' | 'seasonal'
export type ShopItemType = 'consumable' | 'boost' | 'avatar_pack' | 'frame' | 'icon_pack' | 'sound' | 'sound_pack' | 'bundle'
export type ItemRarity = 'common' | 'rare' | 'epic' | 'legendary'
export type BoostType = 'xp_boost' | 'coin_boost' | 'streak_freeze' | 'perfect_day_shield'
export type TransactionType = 'purchase' | 'gift_sent' | 'gift_received' | 'refund'

export interface ShopItem {
  id: string
  name: string
  description?: string
  category: ShopCategory
  type: ShopItemType
  price_coins: number
  price_gems: number
  original_price?: number
  rarity: ItemRarity
  preview_url?: string
  asset_url?: string
  config: Record<string, unknown>
  is_limited: boolean
  available_from?: string
  available_until?: string
  max_purchases?: number
  total_purchased: number
  sort_order: number
  is_featured: boolean
  is_active: boolean
  created_at: string
  updated_at: string
}

export interface UserInventoryItem {
  id: string
  user_id: string
  item_id: string
  quantity: number
  is_equipped: boolean
  purchased_at: string
  expires_at?: string
  item?: ShopItem
}

export interface ShopTransaction {
  id: string
  user_id: string
  item_id: string
  quantity: number
  coins_spent: number
  gems_spent: number
  transaction_type: TransactionType
  gift_to_user_id?: string
  gift_message?: string
  created_at: string
  item?: ShopItem
}

export interface ActiveBoost {
  id: string
  user_id: string
  boost_type: BoostType
  multiplier: number
  started_at: string
  expires_at: string
  source: string
  item_id?: string
  is_active: boolean
}

export interface WishlistItem {
  id: string
  user_id: string
  item_id: string
  added_at: string
  notify_on_sale: boolean
  item?: ShopItem
}

export interface DailyDeal {
  id: string
  item_id: string
  discount_percent: number
  deal_date: string
  is_active: boolean
  item?: ShopItem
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
  xp_earned: number
  coins_earned: number
  notes?: string
  created_at: string
  updated_at: string
}

// ============================================
// V2: FRIENDSHIP
// ============================================

export interface Friendship {
  id: string
  user_id: string
  friend_id: string
  status: FriendshipStatus
  created_at: string
  updated_at: string
}

// ============================================
// V2: SUBSCRIPTION
// ============================================

export interface SubscriptionPlan {
  id: string
  key: string
  name: string
  description?: string
  price_monthly: number
  price_yearly: number
  currency: string
  features: Record<string, unknown>
  limits: Record<string, unknown>
  is_active: boolean
  is_featured: boolean
  sort_order: number
  created_at: string
}

export interface UserSubscription {
  id: string
  user_id: string
  plan_key: string
  status: SubscriptionStatus
  billing_cycle: 'monthly' | 'yearly'
  price_paid: number
  started_at: string
  expires_at: string
  cancelled_at?: string
  payment_provider: string
  provider_subscription_id?: string
  auto_renew: boolean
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

// ============================================
// V2: LEADERBOARD
// ============================================

export interface LeaderboardSnapshot {
  id: string
  user_id: string
  snapshot_date: string
  total_xp: number
  level: number
  current_streak: number
  rank_xp?: number
  rank_streak?: number
  rank_level?: number
  created_at: string
}
