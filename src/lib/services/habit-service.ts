/**
 * Habit Service
 * Following HABITOS_MASTER_ARCHITECTURE.md - Section 5.1 Business Logic Layer
 * Updated for Database v2 Schema
 *
 * Responsibilities:
 * - All habit CRUD operations
 * - Streak calculations (via habit_streak table)
 * - Habit completion logic (including focus timer enforcement)
 * - Analytics aggregation
 *
 * This service is the SINGLE SOURCE OF TRUTH for all habit operations.
 * Frontend NEVER calls Supabase directly for habit data.
 * 
 * V2 Table Mapping:
 * - habits → habit
 * - habit_logs → habit_completion
 * - profiles → user + user_profile
 * - user_rewards → reward_balance
 */

import { getServiceClient } from '@/lib/db/server'
import { queryOne } from '@/lib/db/pg'
import {
  validate,
  createHabitSchema,
  updateHabitSchema,
  completeHabitSchema,
  type CreateHabitInput,
  type UpdateHabitInput,
  type CompleteHabitInput,
} from '@/lib/validation'
import type {
  Habit,
  HabitLog,
  HabitWithStatus,
  HabitCategory,
  CompleteHabitResult,
} from '@/types/database'

// ============================================
// HELPER: Local date formatting (not UTC)
// ============================================
function getLocalDateString(date: Date = new Date()): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

// ============================================
// TYPES
// ============================================

export interface ServiceResult<T> {
  success: boolean
  data?: T
  error?: string
}

export interface HabitStreak {
  current_streak: number
  longest_streak: number
  last_completed_date: string | null
}

export interface HabitAnalytics {
  total_habits: number
  active_habits: number
  total_completions: number
  completions_today: number
  completions_week: number
  completions_month: number
  current_streak: number
  longest_streak: number
  perfect_days: number
  completion_rate: number
  best_category: HabitCategory | null
  best_time_of_day: string | null
  weekly_data: { date: string; completed: number; total: number }[]
}

// ============================================
// HABIT SERVICE
// ============================================

export const habitService = {
  // ============================================
  // READ OPERATIONS
  // ============================================

  /**
   * Get all habits for a user
   */
  async getAll(userId: string): Promise<ServiceResult<Habit[]>> {
    try {
      const supabase = getServiceClient()
      const { data, error } = await supabase
        .from('habit')
        .select('*')
        .eq('user_id', userId)
        .eq('is_deleted', false)
        .order('sort_order', { ascending: true })
        .order('created_at', { ascending: false })

      if (error) throw error

      return { success: true, data: data || [] }
    } catch (error) {
      console.error('Error fetching habits:', error)
      return { success: false, error: 'Failed to fetch habits' }
    }
  },

  /**
   * Get active habits for a user
   */
  async getActive(userId: string): Promise<ServiceResult<Habit[]>> {
    try {
      const supabase = getServiceClient()
      const { data, error } = await supabase
        .from('habit')
        .select('*')
        .eq('user_id', userId)
        .eq('is_active', true)
        .eq('is_deleted', false)
        .order('sort_order', { ascending: true })
        .order('created_at', { ascending: false })

      if (error) throw error

      return { success: true, data: data || [] }
    } catch (error) {
      console.error('Error fetching active habits:', error)
      return { success: false, error: 'Failed to fetch active habits' }
    }
  },

  /**
   * Get a single habit by ID
   */
  async getById(habitId: string, userId: string): Promise<ServiceResult<Habit>> {
    try {
      const supabase = getServiceClient()
      const { data, error } = await supabase
        .from('habit')
        .select('*')
        .eq('id', habitId)
        .eq('user_id', userId)
        .eq('is_deleted', false)
        .single()

      if (error) throw error

      return { success: true, data }
    } catch (error) {
      console.error('Error fetching habit:', error)
      return { success: false, error: 'Habit not found' }
    }
  },

  /**
   * Get habits with today's completion status
   * OPTIMIZED: Single query with left join instead of 2 separate queries
   * V2: Uses habit_completion table (all records are completions, no 'completed' column)
   */
  async getWithTodayStatus(userId: string): Promise<ServiceResult<HabitWithStatus[]>> {
    try {
      const supabase = getServiceClient()
      // Use local date for consistency (not UTC)
      const now = new Date()
      const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`

      // Get ALL active habits first (without filtering by today's completion)
      const { data: habits, error: habitsError } = await supabase
        .from('habit')
        .select('*')
        .eq('user_id', userId)
        .eq('is_active', true)
        .eq('is_deleted', false)
        .order('sort_order', { ascending: true })
        .order('created_at', { ascending: false })

      if (habitsError) throw habitsError

      // Get today's completions separately
      const habitIds = (habits || []).map(h => h.id)
      const { data: completions, error: completionsError } = habitIds.length > 0
        ? await supabase
            .from('habit_completion')
            .select('habit_id, id, value, notes, xp_earned, completed_at')
            .eq('user_id', userId)
            .in('habit_id', habitIds)
            .eq('completion_date', today)
        : { data: [], error: null }

      if (completionsError) throw completionsError

      // Create a map of completions by habit_id
      const completionsMap = new Map(
        (completions || []).map(c => [c.habit_id, c])
      )

      // Transform to HabitWithStatus
      // V2: If a record exists in habit_completion, it's completed
      const habitsWithStatus: HabitWithStatus[] = (habits || []).map((habit) => {
        const completion = completionsMap.get(habit.id) || null
        return {
          ...habit,
          completed_today: !!completion, // V2: existence = completed
          current_value: completion?.value || null,
          notes: completion?.notes || null,
          today_log: completion,
        }
      })

      return { success: true, data: habitsWithStatus }
    } catch (error) {
      console.error('Error fetching habits with status:', error)
      return { success: false, error: 'Failed to fetch habits' }
    }
  },

  /**
   * Get habits by category
   */
  async getByCategory(userId: string, category: HabitCategory): Promise<ServiceResult<Habit[]>> {
    try {
      const supabase = getServiceClient()
      const { data, error } = await supabase
        .from('habit')
        .select('*')
        .eq('user_id', userId)
        .eq('category', category)
        .eq('is_active', true)
        .eq('is_deleted', false)
        .order('sort_order', { ascending: true })

      if (error) throw error

      return { success: true, data: data || [] }
    } catch (error) {
      console.error('Error fetching habits by category:', error)
      return { success: false, error: 'Failed to fetch habits' }
    }
  },

  // ============================================
  // WRITE OPERATIONS
  // ============================================

  /**
   * Create a new habit
   * V2: Uses 'habit' table, 'user' + 'user_profile' for profile, 'reward_balance' for rewards
   */
  async create(userId: string, input: unknown): Promise<ServiceResult<Habit>> {
    const validation = validate(createHabitSchema, input)
    if (!validation.success) {
      return { success: false, error: validation.errors.join(', ') }
    }

    const habitData = validation.data as CreateHabitInput

    try {
      const supabase = getServiceClient()
      
      // V2: Ensure user exists (for users who signed up via OAuth or had profile creation fail)
      const { data: user, error: userError } = await supabase
        .from('user')
        .select('id')
        .eq('id', userId)
        .single()
      
      if (userError || !user) {
        // Try to create user records.
        //
        // This used to be supabase.auth.admin.getUserById(). There is no admin API
        // any more: the auth record lives in auth.users in the same database, so it
        // is a plain read. Schema-qualified, so it goes through query() rather than
        // the adapter's .from(), which only takes a bare table name.
        const authUser = await queryOne<{ email: string | null; raw_user_meta_data: { full_name?: string } | null }>(
          'SELECT email, raw_user_meta_data FROM auth.users WHERE id = $1',
          [userId]
        )
        if (authUser) {
          const email = authUser.email || ''
          const displayName = authUser.raw_user_meta_data?.full_name || email.split('@')[0]
          
          // V2: Create user record
          await supabase.from('user').upsert({
            id: userId,
            email,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          })
          
          // V2: Create user_profile
          await supabase.from('user_profile').upsert({
            user_id: userId,
            display_name: displayName,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          }, { onConflict: 'user_id' })
          
          // V2: Create user_setting
          await supabase.from('user_setting').upsert({
            user_id: userId,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          }, { onConflict: 'user_id' })
          
          // V2: Create reward_balance
          await supabase.from('reward_balance').upsert({
            user_id: userId,
            xp: 0,
            total_xp: 0,
            coins: 0,
            gems: 0,
            level: 1,
          }, { onConflict: 'user_id' })
        } else {
          return { success: false, error: 'User profile not found. Please try logging out and back in.' }
        }
      }
      
      const { data, error } = await supabase
        .from('habit')
        .insert({
          user_id: userId,
          name: habitData.name,
          description: habitData.description || null,
          category: habitData.category,
          type: habitData.type,
          target_value: habitData.target_value || null,
          target_unit: habitData.target_unit || null,
          xp_reward: habitData.xp_reward,
          frequency: habitData.frequency,
          days_of_week: habitData.days_of_week,
          start_time: habitData.start_time || null,
          end_time: habitData.end_time || null,
          reminder_time: habitData.reminder_time || null,
          start_date: habitData.start_date || null,
          end_date: habitData.end_date || null,
          color: habitData.color || null,
          icon: habitData.icon || null,
          tags: habitData.tags || [],
          requires_focus: habitData.requires_focus,
          min_focus_minutes: habitData.min_focus_minutes,
          is_active: habitData.is_active,
        })
        .select()
        .single()

      if (error) {
        console.error('Supabase error creating habit:', error)
        // Check for specific error codes
        if (error.code === '23505') {
          return { success: false, error: 'A habit with this name already exists' }
        }
        throw error
      }

      return { success: true, data }
    } catch (error) {
      console.error('Error creating habit:', error)
      const errorMessage = error instanceof Error ? error.message : 'Failed to create habit'
      // Check for duplicate key error
      if (errorMessage.includes('idx_habit_unique_name_per_user') || errorMessage.includes('duplicate key')) {
        return { success: false, error: 'A habit with this name already exists' }
      }
      return { success: false, error: errorMessage }
    }
  },

  /**
   * Update an existing habit
   */
  async update(habitId: string, userId: string, input: unknown): Promise<ServiceResult<Habit>> {
    const validation = validate(updateHabitSchema, input)
    if (!validation.success) {
      return { success: false, error: validation.errors.join(', ') }
    }

    const habitData = validation.data as UpdateHabitInput

    try {
      const supabase = getServiceClient()
      
      // Build update object, only including defined fields
      const updateData: Record<string, unknown> = { updated_at: new Date().toISOString() }
      
      if (habitData.name !== undefined) updateData.name = habitData.name
      if (habitData.description !== undefined) updateData.description = habitData.description
      if (habitData.category !== undefined) updateData.category = habitData.category
      if (habitData.target_value !== undefined) updateData.target_value = habitData.target_value
      if (habitData.target_unit !== undefined) {
        updateData.target_unit = habitData.target_unit
        // Auto-update focus settings if unit changes to/from minutes
        updateData.requires_focus = habitData.target_unit === 'minutes'
      }
      if (habitData.xp_reward !== undefined) updateData.xp_reward = habitData.xp_reward
      if (habitData.frequency !== undefined) updateData.frequency = habitData.frequency
      if (habitData.days_of_week !== undefined) updateData.days_of_week = habitData.days_of_week
      if (habitData.start_time !== undefined) updateData.start_time = habitData.start_time
      if (habitData.end_time !== undefined) updateData.end_time = habitData.end_time
      if (habitData.reminder_time !== undefined) updateData.reminder_time = habitData.reminder_time
      if (habitData.start_date !== undefined) updateData.start_date = habitData.start_date
      if (habitData.end_date !== undefined) updateData.end_date = habitData.end_date
      if (habitData.tags !== undefined) updateData.tags = habitData.tags
      if (habitData.color !== undefined) updateData.color = habitData.color
      if (habitData.icon !== undefined) updateData.icon = habitData.icon
      if (habitData.is_active !== undefined) updateData.is_active = habitData.is_active
      if (habitData.sort_order !== undefined) updateData.sort_order = habitData.sort_order

      const { data, error } = await supabase
        .from('habit')
        .update(updateData)
        .eq('id', habitId)
        .eq('user_id', userId)
        .eq('is_deleted', false)
        .select()
        .single()

      if (error) throw error

      return { success: true, data }
    } catch (error) {
      console.error('Error updating habit:', error)
      return { success: false, error: 'Failed to update habit' }
    }
  },

  /**
   * Soft delete a habit and its history
   * V2: Also deletes all habit_completion records for this habit
   */
  async delete(habitId: string, userId: string): Promise<ServiceResult<void>> {
    try {
      const supabase = getServiceClient()
      
      // First, delete all habit_completion records for this habit
      // This removes the habit from graphs and analytics
      const { error: completionsError } = await supabase
        .from('habit_completion')
        .delete()
        .eq('habit_id', habitId)
        .eq('user_id', userId)
      
      if (completionsError) {
        console.error('Error deleting habit completions:', completionsError)
        // Continue with habit deletion even if completions deletion fails
      }
      
      // Delete habit_streak record
      const { error: streakError } = await supabase
        .from('habit_streak')
        .delete()
        .eq('habit_id', habitId)
        .eq('user_id', userId)
      
      if (streakError) {
        console.error('Error deleting habit streak:', streakError)
      }
      
      // Then soft delete the habit
      const { error } = await supabase
        .from('habit')
        .update({ 
          is_deleted: true, 
          deleted_at: new Date().toISOString(),
          updated_at: new Date().toISOString() 
        })
        .eq('id', habitId)
        .eq('user_id', userId)

      if (error) throw error

      return { success: true }
    } catch (error) {
      console.error('Error deleting habit:', error)
      return { success: false, error: 'Failed to delete habit' }
    }
  },

  /**
   * Archive a habit (set is_active = false)
   */
  async archive(habitId: string, userId: string): Promise<ServiceResult<Habit>> {
    return this.update(habitId, userId, { is_active: false })
  },

  /**
   * Restore an archived habit
   */
  async restore(habitId: string, userId: string): Promise<ServiceResult<Habit>> {
    return this.update(habitId, userId, { is_active: true })
  },

  // ============================================
  // COMPLETION OPERATIONS
  // ============================================

  /**
   * Complete a habit for today
   * Focus habits can ONLY be completed via focus source
   * V2: Uses habit_completion table, habit_streak table, add_reward function
   * 
   * IDEMPOTENCY: If habit was already completed today with XP awarded,
   * subsequent calls will NOT award additional XP (prevents double XP exploit)
   */
  async complete(
    habitId: string,
    userId: string,
    input: unknown
  ): Promise<ServiceResult<CompleteHabitResult>> {
    const validation = validate(completeHabitSchema, input)
    if (!validation.success) {
      return { success: false, error: validation.errors.join(', ') }
    }

    const completionData = validation.data as CompleteHabitInput
    const today = getLocalDateString()
    const yesterday = getLocalDateString(new Date(Date.now() - 86400000))

    try {
      const supabase = getServiceClient()

      // Get habit
      const { data: habit, error: habitError } = await supabase
        .from('habit')
        .select('*')
        .eq('id', habitId)
        .eq('user_id', userId)
        .eq('is_active', true)
        .eq('is_deleted', false)
        .single()

      if (habitError || !habit) {
        return { success: false, error: 'Habit not found' }
      }

      // Focus habits can ONLY be completed via focus source
      // V2: source values are 'manual', 'focus', 'api', 'auto'
      const source = completionData.source === 'focus_timer' ? 'focus' : completionData.source
      if (habit.requires_focus && source !== 'focus') {
        return { success: false, error: 'Focus habits can only be completed via focus timer' }
      }

      // FOCUS SESSION VALIDATION: Verify a completed focus session exists when source='focus'
      // SECURITY FIX: Now checks for UNUSED focus sessions to prevent XP farming
      // Each focus session can only be used to complete ONE habit
      if (source === 'focus') {
        const todayStart = new Date()
        todayStart.setHours(0, 0, 0, 0)
        
        // Find a completed focus session that hasn't been used for any habit yet
        // V2: focus_session table with status column
        const { data: focusSessions, error: focusError } = await supabase
          .from('focus_session')
          .select('id, ended_at, duration_minutes')
          .eq('user_id', userId)
          .eq('type', 'focus')
          .eq('status', 'completed')
          .gte('started_at', todayStart.toISOString())
          .order('ended_at', { ascending: false })

        if (focusError) {
          console.error('Error checking focus sessions:', focusError)
          return { success: false, error: 'Failed to verify focus session' }
        }

        // Require at least one completed focus session today
        if (!focusSessions || focusSessions.length === 0) {
          return { success: false, error: 'No completed focus session found. Complete a focus session first.' }
        }

        // Get all habit completions that have claimed focus sessions today
        const { data: claimedCompletions, error: claimedError } = await supabase
          .from('habit_completion')
          .select('focus_session_id')
          .eq('user_id', userId)
          .eq('completion_date', today)
          .not('focus_session_id', 'is', null)

        if (claimedError) {
          console.error('Error checking claimed sessions:', claimedError)
          return { success: false, error: 'Failed to verify focus session' }
        }

        const claimedSessionIds = new Set((claimedCompletions || []).map(l => l.focus_session_id))
        
        // Find an unclaimed focus session that meets the minimum duration
        const minMinutes = habit.min_focus_minutes || 0
        const availableSession = focusSessions.find(session => {
          // Session must not be claimed
          if (claimedSessionIds.has(session.id)) return false
          // Session must meet minimum duration
          const sessionMinutes = session.duration_minutes || 0
          if (minMinutes > 0 && sessionMinutes < minMinutes) return false
          return true
        })

        if (!availableSession) {
          // Check if there are sessions but they're all claimed
          const hasUnclaimedSessions = focusSessions.some(s => !claimedSessionIds.has(s.id))
          if (!hasUnclaimedSessions) {
            return { 
              success: false, 
              error: 'All focus sessions today have been used. Complete another focus session to claim this habit.' 
            }
          }
          // Sessions exist but don't meet duration requirement
          return { 
            success: false, 
            error: `Focus session must be at least ${minMinutes} minutes. Complete a longer focus session.` 
          }
        }

        // Store the session ID to link with the habit completion
        // @ts-expect-error - Adding focus_session_id to completionData for use in completion creation
        completionData.focus_session_id = availableSession.id
      }

      // IDEMPOTENCY CHECK: Check if already completed today with XP awarded
      const { data: existingCompletion } = await supabase
        .from('habit_completion')
        .select('id, xp_earned, coins_earned, focus_session_id')
        .eq('habit_id', habitId)
        .eq('user_id', userId)
        .eq('completion_date', today)
        .single()

      // If already completed with XP, return success without awarding more
      if (existingCompletion && existingCompletion.xp_earned > 0) {
        // Get current streak from habit_streak table
        const { data: streakData } = await supabase
          .from('habit_streak')
          .select('current_streak')
          .eq('habit_id', habitId)
          .single()
        
        return {
          success: true,
          data: {
            success: true,
            completed: true,
            xp_earned: 0, // No additional XP
            coins_earned: 0, // No additional coins
            streak_bonus: 0,
            new_streak: streakData?.current_streak || 0,
            log_id: existingCompletion.id,
            already_completed: true, // Flag to indicate idempotent response
          },
        }
      }

      // RACE CONDITION PROTECTION: If focus session already claimed, reject
      // @ts-expect-error - focus_session_id is dynamically added for focus source
      const focusSessionId = completionData.focus_session_id
      if (focusSessionId && existingCompletion?.focus_session_id && existingCompletion.focus_session_id !== focusSessionId) {
        return { 
          success: false, 
          error: 'This habit was already completed with a different focus session.' 
        }
      }

      // Determine completion status for numeric habits
      let completed = true
      if (habit.type === 'numeric') {
        completed = (completionData.value || 0) >= (habit.target_value || 0)
      }

      // Get current streak info
      const { data: currentStreak } = await supabase
        .from('habit_streak')
        .select('current_streak, longest_streak, last_completion_date')
        .eq('habit_id', habitId)
        .single()

      // CRITICAL FIX: Use atomic function to prevent race conditions
      // This replaces the manual streak calculation with a database function
      const { data: streakRows, error: streakError } = await supabase
        .rpc('update_habit_streak_atomic', {
          p_habit_id: habitId,
          p_user_id: userId,
          p_completion_date: today
        })

      if (streakError) {
        console.error('Error updating streak atomically:', streakError)
        // Fallback to manual calculation if RPC fails
      }

      // PostgREST let you chain .single() onto an rpc() call; the adapter returns the
      // raw result set, so unwrap the first row here to keep `streakResult` an object.
      const streakResult = Array.isArray(streakRows) ? streakRows[0] : streakRows

      const newStreak = (streakResult as any)?.new_streak || currentStreak?.current_streak || 1
      const newLongestStreak = (streakResult as any)?.longest_streak || currentStreak?.longest_streak || 1

      // Calculate XP (Focus habits get 2x = 20 XP)
      let xpEarned = habit.requires_focus ? 20 : habit.xp_reward
      let streakBonus = 0
      let coinsEarned = 0

      // Streak bonus (every 7 days = +5 XP)
      if (completed && newStreak > 0 && newStreak % 7 === 0) {
        streakBonus = Math.floor(newStreak / 7) * 5
        xpEarned += streakBonus
        coinsEarned = 1 // Bonus coin for weekly streak
      }

      // V2: Insert into habit_completion (all records are completions, no 'completed' column)
      // Uses upsert with unique constraint on (user_id, habit_id, completion_date) to prevent race conditions
      const { data: completion, error: completionError } = await supabase
        .from('habit_completion')
        .upsert(
          {
            user_id: userId,
            habit_id: habitId,
            completion_date: today,
            value: completionData.value || null,
            notes: completionData.notes || null,
            source: source,
            xp_earned: xpEarned,
            coins_earned: coinsEarned,
            streak_bonus: streakBonus,
            // @ts-expect-error - focus_session_id is dynamically added for focus source
            focus_session_id: completionData.focus_session_id || null,
          },
          { onConflict: 'user_id,habit_id,completion_date' }
        )
        .select()
        .single()

      if (completionError) throw completionError

      // NOTE: Streak update is now handled by atomic function above
      // No need to manually update habit_streak table

      // V2: Award XP using add_reward function (with fallback)
      if (xpEarned > 0) {
        const { error: xpError } = await supabase.rpc('add_reward', {
          p_user_id: userId,
          p_currency: 'xp',
          p_amount: xpEarned,
          p_source_type: 'habit_completion',
          p_source_id: completion.id,
          p_description: `Completed habit: ${habit.name}`,
        })
        if (xpError) {
          console.error('Error awarding XP via RPC:', xpError)
          // Fallback: Update reward_balance directly
          const { data: currentBalance } = await supabase
            .from('reward_balance')
            .select('xp, total_xp')
            .eq('user_id', userId)
            .single()
          
          if (currentBalance) {
            await supabase
              .from('reward_balance')
              .update({
                xp: (currentBalance.xp || 0) + xpEarned,
                total_xp: (currentBalance.total_xp || 0) + xpEarned,
                updated_at: new Date().toISOString(),
              })
              .eq('user_id', userId)
          }
        }
      }

      // V2: Award coins using add_reward function (with fallback)
      if (coinsEarned > 0) {
        const { error: coinsError } = await supabase.rpc('add_reward', {
          p_user_id: userId,
          p_currency: 'coins',
          p_amount: coinsEarned,
          p_source_type: 'habit_completion',
          p_source_id: completion.id,
          p_description: `Streak bonus for habit: ${habit.name}`,
        })
        if (coinsError) {
          console.error('Error awarding coins via RPC:', coinsError)
          // Fallback: Update reward_balance directly
          const { data: currentBalance } = await supabase
            .from('reward_balance')
            .select('coins')
            .eq('user_id', userId)
            .single()
          
          if (currentBalance) {
            await supabase
              .from('reward_balance')
              .update({
                coins: (currentBalance.coins || 0) + coinsEarned,
                updated_at: new Date().toISOString(),
              })
              .eq('user_id', userId)
          }
        }
      }

      // CRITICAL FIX: Check for perfect day and update streak milestones
      // This was missing - updateStreak() was never called!
      const { data: allHabits } = await supabase
        .from('habit')
        .select('id')
        .eq('user_id', userId)
        .eq('is_active', true)
        .eq('is_deleted', false)

      const { data: todayCompletions } = await supabase
        .from('habit_completion')
        .select('habit_id')
        .eq('user_id', userId)
        .eq('completion_date', today)

      const isPerfectDay = allHabits && todayCompletions && 
        allHabits.length > 0 && 
        todayCompletions.length >= allHabits.length

      // Import streakService dynamically to avoid circular dependency
      const { streakService } = await import('./streak-service')
      const streakUpdate = await streakService.updateStreak(userId, isPerfectDay || false)
      
      // Log new milestones for potential notifications
      if (streakUpdate.success && streakUpdate.data?.newMilestones && streakUpdate.data.newMilestones.length > 0) {
        console.log('[Habit Complete] New milestones available:', streakUpdate.data.newMilestones)
      }

      return {
        success: true,
        data: {
          success: true,
          completed,
          xp_earned: xpEarned,
          coins_earned: coinsEarned,
          streak_bonus: streakBonus,
          new_streak: newStreak,
          log_id: completion.id,
        },
      }
    } catch (error) {
      console.error('Error completing habit:', error)
      return { success: false, error: 'Failed to complete habit' }
    }
  },

  /**
   * Toggle habit completion (for boolean habits)
   * V2: Uses habit_completion table
   */
  async toggle(habitId: string, userId: string): Promise<ServiceResult<HabitLog | CompleteHabitResult>> {
    const today = getLocalDateString()

    try {
      const supabase = getServiceClient()

      // Get habit
      const { data: habit } = await supabase
        .from('habit')
        .select('requires_focus')
        .eq('id', habitId)
        .eq('user_id', userId)
        .single()

      // Focus habits cannot be toggled manually
      if (habit?.requires_focus) {
        return { success: false, error: 'Focus habits can only be completed via focus timer' }
      }

      // V2: Check if completion exists (existence = completed)
      const { data: existing } = await supabase
        .from('habit_completion')
        .select('id')
        .eq('habit_id', habitId)
        .eq('user_id', userId)
        .eq('completion_date', today)
        .single()

      if (!existing) {
        // Complete the habit
        return this.complete(habitId, userId, { source: 'manual' })
      } else {
        // V2: Delete the completion record to "uncomplete"
        const { error } = await supabase
          .from('habit_completion')
          .delete()
          .eq('id', existing.id)

        if (error) throw error
        
        // Return a minimal response indicating uncompleted
        return { 
          success: true, 
          data: { 
            id: existing.id, 
            completed: false 
          } as unknown as HabitLog 
        }
      }
    } catch (error) {
      console.error('Error toggling habit:', error)
      return { success: false, error: 'Failed to toggle habit' }
    }
  },

  // ============================================
  // LOGS OPERATIONS
  // ============================================

  /**
   * Get habit logs for a date range
   * V2: Uses habit_completion table with completion_date column
   */
  async getLogs(
    userId: string,
    startDate: string,
    endDate: string,
    habitId?: string
  ): Promise<ServiceResult<HabitLog[]>> {
    try {
      const supabase = getServiceClient()
      let query = supabase
        .from('habit_completion')
        .select('*')
        .eq('user_id', userId)
        .gte('completion_date', startDate)
        .lte('completion_date', endDate)
        .order('completion_date', { ascending: false })

      if (habitId) {
        query = query.eq('habit_id', habitId)
      }

      const { data, error } = await query

      if (error) throw error

      // V2: Transform to match HabitLog interface (add completed: true since all records are completions)
      const logs = (data || []).map(completion => ({
        ...completion,
        date: completion.completion_date,
        completed: true,
      }))

      return { success: true, data: logs as HabitLog[] }
    } catch (error) {
      console.error('Error fetching logs:', error)
      return { success: false, error: 'Failed to fetch logs' }
    }
  },

  // ============================================
  // STREAK OPERATIONS
  // ============================================

  /**
   * Get streak info for a user
   * V2: Uses habit_completion table with completion_date column
   */
  async getStreak(userId: string): Promise<ServiceResult<HabitStreak>> {
    try {
      const supabase = getServiceClient()

      const { data: completions, error } = await supabase
        .from('habit_completion')
        .select('completion_date')
        .eq('user_id', userId)
        .order('completion_date', { ascending: false })

      if (error) throw error

      if (!completions || completions.length === 0) {
        return {
          success: true,
          data: { current_streak: 0, longest_streak: 0, last_completed_date: null },
        }
      }

      const uniqueDates = Array.from(new Set(completions.map((c) => c.completion_date))).sort().reverse()
      const today = getLocalDateString()
      const yesterday = getLocalDateString(new Date(Date.now() - 86400000))

      let currentStreak = 0
      if (uniqueDates[0] === today || uniqueDates[0] === yesterday) {
        currentStreak = 1
        let expectedDate = new Date(uniqueDates[0])

        for (let i = 1; i < uniqueDates.length; i++) {
          expectedDate.setDate(expectedDate.getDate() - 1)
          const expectedDateStr = getLocalDateString(expectedDate)

          if (uniqueDates[i] === expectedDateStr) {
            currentStreak++
          } else {
            break
          }
        }
      }

      let longestStreak = 0
      let tempStreak = 1

      for (let i = 1; i < uniqueDates.length; i++) {
        const prevDate = new Date(uniqueDates[i - 1])
        const currDate = new Date(uniqueDates[i])
        const diffDays = Math.floor((prevDate.getTime() - currDate.getTime()) / (1000 * 60 * 60 * 24))

        if (diffDays === 1) {
          tempStreak++
        } else {
          longestStreak = Math.max(longestStreak, tempStreak)
          tempStreak = 1
        }
      }
      longestStreak = Math.max(longestStreak, tempStreak, currentStreak)

      return {
        success: true,
        data: {
          current_streak: currentStreak,
          longest_streak: longestStreak,
          last_completed_date: uniqueDates[0] || null,
        },
      }
    } catch (error) {
      console.error('Error calculating streak:', error)
      return { success: false, error: 'Failed to calculate streak' }
    }
  },

  // ============================================
  // ANALYTICS
  // ============================================

  /**
   * Get habit analytics for a user
   * V2: Uses habit and habit_completion tables
   */
  async getAnalytics(userId: string): Promise<ServiceResult<HabitAnalytics>> {
    try {
      const supabase = getServiceClient()
      const today = new Date()
      const weekAgo = new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000)
      const monthAgo = new Date(today.getTime() - 30 * 24 * 60 * 60 * 1000)

      const { data: habits } = await supabase
        .from('habit')
        .select('id, is_active, category')
        .eq('user_id', userId)
        .eq('is_deleted', false)

      const totalHabits = habits?.length || 0
      const activeHabits = habits?.filter((h) => h.is_active).length || 0

      // V2: All records in habit_completion are completions
      const { data: completions } = await supabase
        .from('habit_completion')
        .select('completion_date')
        .eq('user_id', userId)

      const totalCompletions = completions?.length || 0
      const todayStr = getLocalDateString(today)
      const weekAgoStr = getLocalDateString(weekAgo)
      const monthAgoStr = getLocalDateString(monthAgo)

      const completionsToday = completions?.filter((c) => c.completion_date === todayStr).length || 0
      const completionsWeek = completions?.filter((c) => c.completion_date >= weekAgoStr).length || 0
      const completionsMonth = completions?.filter((c) => c.completion_date >= monthAgoStr).length || 0

      const streakResult = await this.getStreak(userId)
      const streak = streakResult.data || { current_streak: 0, longest_streak: 0 }

      const possibleCompletions = activeHabits * 30
      const completionRate = possibleCompletions > 0 
        ? Math.round((completionsMonth / possibleCompletions) * 100) 
        : 0

      const allDates = Array.from(new Set(completions?.map((c) => c.completion_date) || []))
      let perfectDays = 0
      for (const date of allDates) {
        const completedOnDate = completions?.filter((c) => c.completion_date === date).length || 0
        if (completedOnDate >= activeHabits && activeHabits > 0) {
          perfectDays++
        }
      }

      const weeklyData: { date: string; completed: number; total: number }[] = []
      for (let i = 6; i >= 0; i--) {
        const date = new Date(today.getTime() - i * 24 * 60 * 60 * 1000)
        const dateStr = getLocalDateString(date)
        const completed = completions?.filter((c) => c.completion_date === dateStr).length || 0
        weeklyData.push({ date: dateStr, completed, total: activeHabits })
      }

      const categoryCompletions: Record<string, number> = {}
      for (const habit of habits || []) {
        if (habit.category) {
          categoryCompletions[habit.category] = (categoryCompletions[habit.category] || 0) + 1
        }
      }
      const bestCategory = Object.entries(categoryCompletions).sort(
        ([, a], [, b]) => b - a
      )[0]?.[0] as HabitCategory | null

      return {
        success: true,
        data: {
          total_habits: totalHabits,
          active_habits: activeHabits,
          total_completions: totalCompletions,
          completions_today: completionsToday,
          completions_week: completionsWeek,
          completions_month: completionsMonth,
          current_streak: streak.current_streak,
          longest_streak: streak.longest_streak,
          perfect_days: perfectDays,
          completion_rate: completionRate,
          best_category: bestCategory,
          best_time_of_day: null,
          weekly_data: weeklyData,
        },
      }
    } catch (error) {
      console.error('Error fetching analytics:', error)
      return { success: false, error: 'Failed to fetch analytics' }
    }
  },

  // ============================================
  // UTILITY METHODS
  // ============================================

  /**
   * Count active habits for a user
   */
  async count(userId: string): Promise<ServiceResult<number>> {
    try {
      const supabase = getServiceClient()
      const { count, error } = await supabase
        .from('habit')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', userId)
        .eq('is_active', true)
        .eq('is_deleted', false)

      if (error) throw error

      return { success: true, data: count || 0 }
    } catch (error) {
      console.error('Error counting habits:', error)
      return { success: false, error: 'Failed to count habits' }
    }
  },

  /**
   * Reorder habits
   */
  async reorder(userId: string, habitIds: string[]): Promise<ServiceResult<void>> {
    try {
      const supabase = getServiceClient()
      
      const updates = habitIds.map((id, index) => ({
        id,
        user_id: userId,
        sort_order: index,
        updated_at: new Date().toISOString(),
      }))

      for (const update of updates) {
        await supabase
          .from('habit')
          .update({ sort_order: update.sort_order, updated_at: update.updated_at })
          .eq('id', update.id)
          .eq('user_id', userId)
      }

      return { success: true, data: undefined }
    } catch (error) {
      console.error('Error reordering habits:', error)
      return { success: false, error: 'Failed to reorder habits' }
    }
  },
}
