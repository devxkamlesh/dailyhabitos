/**
 * Admin Service
 * Following HABITOS_MASTER_ARCHITECTURE.md - Section 5.1 Business Logic Layer
 *
 * Responsibilities:
 * - User management (list, view, ban, unban)
 * - System analytics and metrics
 * - System settings management
 * - Badge management
 * - Content moderation
 * - Audit logging
 *
 * This service is ADMIN ONLY - all methods require admin verification.
 */

import { getServiceClient } from '@/lib/db/server'
import { query } from '@/lib/db/pg'

// ============================================
// TYPES
// ============================================

export interface AdminUser {
  id: string
  email: string
  full_name: string | null
  username: string | null
  avatar_url: string | null
  plan: 'free' | 'pro' | 'premium'
  is_banned: boolean
  ban_reason: string | null
  banned_at: string | null
  created_at: string
  last_sign_in: string | null
  habits_count: number
  total_completions: number
}

export interface UserDetails extends AdminUser {
  rewards: {
    coins: number
    gems: number
    xp: number
    level: number
    current_streak: number
    longest_streak: number
  } | null
  subscription: {
    plan_key: string
    status: string
    expires_at: string | null
  } | null
}


export interface SystemAnalytics {
  users: {
    total: number
    active_today: number
    active_week: number
    active_month: number
    new_today: number
    new_week: number
    new_month: number
    by_plan: Record<string, number>
  }
  habits: {
    total: number
    active: number
    completions_today: number
    completions_week: number
    completions_month: number
    avg_per_user: number
  }
  revenue: {
    total: number
    this_month: number
    last_month: number
    by_plan: Record<string, number>
    ad_revenue: number
  }
  engagement: {
    avg_daily_active: number
    avg_session_duration: number
    retention_7day: number
    retention_30day: number
  }
}

export interface SystemSettings {
  id: string
  key: string
  value: string
  description: string | null
  category: string
  is_public: boolean
  updated_at: string
  updated_by: string | null
}

export interface AuditLog {
  id: string
  admin_id: string
  admin_email: string
  action: string
  target_type: string
  target_id: string | null
  details: Record<string, unknown> | null
  ip_address: string | null
  created_at: string
}

export interface Badge {
  id: string
  name: string
  description: string | null
  icon: string | null
  rarity: 'common' | 'rare' | 'epic' | 'legendary'
  category: string | null
  requirement_type: string | null
  requirement_value: number | null
  xp_reward: number
  coin_reward: number
  is_active: boolean
  created_at: string
}

export interface ServiceResult<T> {
  success: boolean
  data?: T
  error?: string
}

export interface PaginatedResult<T> {
  data: T[]
  total: number
  page: number
  pageSize: number
  totalPages: number
}


// ============================================
// ADMIN SERVICE
// ============================================

export const adminService = {
  // ============================================
  // ADMIN VERIFICATION
  // ============================================

  /**
   * Verify if user is an admin (V2: user_admin_role table)
   * V2 schema: role_key instead of role, no is_active column, uses expires_at
   */
  async isAdmin(userId: string): Promise<boolean> {
    try {
      const supabase = getServiceClient()
      const { data, error } = await supabase
        .from('user_admin_role')
        .select('id')
        .eq('user_id', userId)
        .or('expires_at.is.null,expires_at.gt.now()')
        .limit(1)
        .single()

      return !error && !!data
    } catch {
      return false
    }
  },

  /**
   * Get admin details (V2: user_admin_role table)
   * V2 schema: role_key instead of role, permissions come from admin_role table
   */
  async getAdminDetails(userId: string): Promise<ServiceResult<{ role: string; permissions: string[] }>> {
    try {
      // Was `.select('role_key, admin_role:role_key(permissions)')`. The adapter has no
      // join planner, so the role -> permissions lookup is an explicit JOIN. Only
      // `{ role, permissions }` ever left this method, so no caller shape changes.
      const rows = await query<{ role_key: string; permissions: unknown }>(
        `SELECT r.role_key, ar.permissions
           FROM user_admin_role r
           LEFT JOIN admin_role ar ON ar.key = r.role_key
          WHERE r.user_id = $1
            AND (r.expires_at IS NULL OR r.expires_at > NOW())
          LIMIT 1`,
        [userId]
      )

      const row = rows[0]
      if (!row) throw new Error('Not an admin')

      const permissions = Array.isArray(row.permissions) ? (row.permissions as string[]) : []
      return { success: true, data: { role: row.role_key, permissions } }
    } catch {
      return { success: false, error: 'Not an admin' }
    }
  },


  // ============================================
  // USER MANAGEMENT
  // ============================================

  /**
   * Get paginated list of users
   */
  /**
   * Get paginated list of users (V2: user + user_profile + user_subscription + habit tables)
   */
  async getUsers(
    page: number = 1,
    pageSize: number = 20,
    filters?: {
      search?: string
      plan?: string
      status?: 'active' | 'banned'
      sortBy?: 'created_at' | 'last_sign_in' | 'habits_count'
      sortOrder?: 'asc' | 'desc'
    }
  ): Promise<ServiceResult<PaginatedResult<AdminUser>>> {
    try {
      const offset = (page - 1) * pageSize

      // Was `select('*, user_profile(*), user_subscription(plan), habit(count)')`. The
      // adapter has no join planner, so this is explicit SQL that rebuilds the same row
      // shape the embed produced: `user_profile` a nested object, `user_subscription` and
      // `habit` arrays. The mapping below is therefore untouched.
      //
      // `SELECT u.*` rather than a column list on purpose: the mapping reads
      // ban_reason / banned_at / last_sign_in, which are not columns on `user` in the v4
      // schema. A star keeps them undefined exactly as before instead of turning a known
      // schema gap into a hard query error.
      const conditions: string[] = []
      const params: unknown[] = []

      if (filters?.search) {
        params.push(`%${filters.search}%`)
        const placeholder = `$${params.length}`
        conditions.push(
          `(u.email ILIKE ${placeholder} OR p.display_name ILIKE ${placeholder} OR p.username ILIKE ${placeholder})`
        )
      }

      if (filters?.status === 'banned') {
        conditions.push('u.is_banned = true')
      } else if (filters?.status === 'active') {
        conditions.push('u.is_banned = false')
      }

      const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : ''

      // ORDER BY cannot be parameterised, so the sort key is resolved through a map.
      // An unexpected value falls back to created_at instead of reaching the query.
      const sortColumns: Record<string, string> = {
        created_at: 'u.created_at',
        last_sign_in: 'u.last_sign_in',
        habits_count: 'habits_count',
      }
      const sortColumn = sortColumns[filters?.sortBy ?? 'created_at'] ?? 'u.created_at'
      const sortDirection = filters?.sortOrder === 'asc' ? 'ASC' : 'DESC'

      const data = await query<Record<string, any>>(
        `SELECT u.*,
                CASE WHEN p.user_id IS NULL THEN NULL ELSE to_jsonb(p.*) END AS user_profile,
                COALESCE(s.subscriptions, '[]'::jsonb) AS user_subscription,
                jsonb_build_array(jsonb_build_object('count', h.habits_count)) AS habit,
                h.habits_count
           FROM "user" u
           LEFT JOIN user_profile p ON p.user_id = u.id
           LEFT JOIN LATERAL (
             SELECT jsonb_agg(jsonb_build_object('plan_key', us.plan_key) ORDER BY us.created_at DESC) AS subscriptions
               FROM user_subscription us
              WHERE us.user_id = u.id
           ) s ON TRUE
           LEFT JOIN LATERAL (
             SELECT count(*)::int AS habits_count FROM habit hh WHERE hh.user_id = u.id
           ) h ON TRUE
           ${where}
          ORDER BY ${sortColumn} ${sortDirection}
          LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, pageSize, offset]
      )

      // Counted separately so LIMIT does not truncate the total, which is what the
      // `count: 'exact'` option used to do.
      const countRows = await query<{ count: number }>(
        `SELECT count(*)::int AS count
           FROM "user" u
           LEFT JOIN user_profile p ON p.user_id = u.id
           ${where}`,
        params
      )
      const count = countRows[0]?.count ?? 0

      const users: AdminUser[] = (data || []).map((user) => ({
        id: user.id,
        email: user.email,
        full_name: user.user_profile?.display_name || null, // V2: use display_name
        username: user.user_profile?.username || null,
        avatar_url: user.user_profile?.avatar_url || null,
        plan: user.user_subscription?.[0]?.plan_key || 'free', // V2: use plan_key
        is_banned: user.is_banned || false,
        ban_reason: user.ban_reason,
        banned_at: user.banned_at,
        created_at: user.created_at,
        last_sign_in: user.last_sign_in,
        habits_count: user.habit?.[0]?.count || 0,
        total_completions: 0,
      }))

      return {
        success: true,
        data: {
          data: users,
          total: count || 0,
          page,
          pageSize,
          totalPages: Math.ceil((count || 0) / pageSize),
        },
      }
    } catch (error) {
      console.error('Error fetching users:', error)
      return { success: false, error: 'Failed to fetch users' }
    }
  },


  /**
   * Get detailed user information (V2: user + user_profile + reward_balance + user_subscription + habit + habit_completion)
   */
  async getUserDetails(userId: string): Promise<ServiceResult<UserDetails>> {
    try {
      const supabase = getServiceClient()

      // V2: Get user with profile.
      // Was `select('*, user_profile(*)')`; the embed becomes a LEFT JOIN and the profile
      // is folded back into a nested `user_profile` object, so the merge below is unchanged.
      const userRows = await query<Record<string, any>>(
        `SELECT u.*,
                CASE WHEN p.user_id IS NULL THEN NULL ELSE to_jsonb(p.*) END AS user_profile
           FROM "user" u
           LEFT JOIN user_profile p ON p.user_id = u.id
          WHERE u.id = $1
          LIMIT 1`,
        [userId]
      )

      const userData = userRows[0]
      if (!userData) throw new Error('User not found')

      // V2: Get rewards from reward_balance
      const { data: rewards } = await supabase
        .from('reward_balance')
        .select('coins, gems, xp, level, current_streak, longest_streak')
        .eq('user_id', userId)
        .single()

      // V2: Get subscription from user_subscription
      const { data: subscription } = await supabase
        .from('user_subscription')
        .select('plan_key, status, expires_at')
        .eq('user_id', userId)
        .single()

      // V2: Get habits count from habit table
      const { count: habitsCount } = await supabase
        .from('habit')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', userId)
        .eq('is_active', true)

      // V2: Get completions count from habit_completion table
      const { count: completionsCount } = await supabase
        .from('habit_completion')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', userId)

      // Merge user and profile data
      const profile = {
        id: userData.id,
        email: userData.email,
        full_name: userData.user_profile?.display_name || null, // V2: use display_name
        username: userData.user_profile?.username || null,
        avatar_url: userData.user_profile?.avatar_url || null,
        is_banned: userData.is_banned || false,
        ban_reason: userData.ban_reason,
        banned_at: userData.banned_at,
        created_at: userData.created_at,
        last_sign_in: userData.last_sign_in,
      }

      return {
        success: true,
        data: {
          ...profile,
          plan: subscription?.plan_key || 'free', // V2: use plan_key
          habits_count: habitsCount || 0,
          total_completions: completionsCount || 0,
          rewards,
          subscription,
        },
      }
    } catch (error) {
      console.error('Error fetching user details:', error)
      return { success: false, error: 'Failed to fetch user details' }
    }
  },

  /**
   * Ban a user (V2: user table)
   */
  async banUser(
    adminId: string,
    userId: string,
    reason: string
  ): Promise<ServiceResult<void>> {
    try {
      const supabase = getServiceClient()

      const { error } = await supabase
        .from('user')
        .update({
          is_banned: true,
          ban_reason: reason,
          banned_at: new Date().toISOString(),
        })
        .eq('id', userId)

      if (error) throw error

      // Log the action
      await this.logAction(adminId, 'ban_user', 'user', userId, { reason })

      return { success: true }
    } catch (error) {
      console.error('Error banning user:', error)
      return { success: false, error: 'Failed to ban user' }
    }
  },

  /**
   * Unban a user (V2: user table)
   */
  async unbanUser(adminId: string, userId: string): Promise<ServiceResult<void>> {
    try {
      const supabase = getServiceClient()

      const { error } = await supabase
        .from('user')
        .update({
          is_banned: false,
          ban_reason: null,
          banned_at: null,
        })
        .eq('id', userId)

      if (error) throw error

      await this.logAction(adminId, 'unban_user', 'user', userId)

      return { success: true }
    } catch (error) {
      console.error('Error unbanning user:', error)
      return { success: false, error: 'Failed to unban user' }
    }
  },


  /**
   * Update user's plan (admin override) (V2: user_subscription table)
   */
  async updateUserPlan(
    adminId: string,
    userId: string,
    plan: 'free' | 'pro' | 'premium',
    expiresAt?: string
  ): Promise<ServiceResult<void>> {
    try {
      const supabase = getServiceClient()

      const { error } = await supabase
        .from('user_subscription')
        .upsert({
          user_id: userId,
          plan,
          status: 'active',
          expires_at: expiresAt || null,
          updated_at: new Date().toISOString(),
        }, { onConflict: 'user_id' })

      if (error) throw error

      await this.logAction(adminId, 'update_plan', 'user', userId, { plan, expiresAt })

      return { success: true }
    } catch (error) {
      console.error('Error updating user plan:', error)
      return { success: false, error: 'Failed to update plan' }
    }
  },

  /**
   * Add coins/gems to user (admin grant) (V2: reward_balance table)
   */
  async grantRewards(
    adminId: string,
    userId: string,
    rewards: { coins?: number; gems?: number; xp?: number }
  ): Promise<ServiceResult<void>> {
    try {
      const supabase = getServiceClient()

      const { data: current, error: fetchError } = await supabase
        .from('reward_balance')
        .select('coins, gems, xp')
        .eq('user_id', userId)
        .single()

      if (fetchError && fetchError.code !== 'PGRST116') throw fetchError

      const newRewards = {
        user_id: userId,
        coins: (current?.coins || 0) + (rewards.coins || 0),
        gems: (current?.gems || 0) + (rewards.gems || 0),
        xp: (current?.xp || 0) + (rewards.xp || 0),
        updated_at: new Date().toISOString(),
      }

      const { error } = await supabase
        .from('reward_balance')
        .upsert(newRewards, { onConflict: 'user_id' })

      if (error) throw error

      await this.logAction(adminId, 'grant_rewards', 'user', userId, rewards)

      return { success: true }
    } catch (error) {
      console.error('Error granting rewards:', error)
      return { success: false, error: 'Failed to grant rewards' }
    }
  },


  // ============================================
  // SYSTEM ANALYTICS
  // ============================================

  /**
   * Get system-wide analytics (V2: user, user_subscription, habit, habit_completion, payment_order tables)
   */
  async getAnalytics(): Promise<ServiceResult<SystemAnalytics>> {
    try {
      const supabase = getServiceClient()
      const now = new Date()
      const today = now.toISOString().split('T')[0]
      const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000).toISOString()
      const monthAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000).toISOString()

      // V2: User stats from user table
      const { count: totalUsers } = await supabase
        .from('user')
        .select('*', { count: 'exact', head: true })

      const { count: newToday } = await supabase
        .from('user')
        .select('*', { count: 'exact', head: true })
        .gte('created_at', `${today}T00:00:00Z`)

      const { count: newWeek } = await supabase
        .from('user')
        .select('*', { count: 'exact', head: true })
        .gte('created_at', weekAgo)

      const { count: newMonth } = await supabase
        .from('user')
        .select('*', { count: 'exact', head: true })
        .gte('created_at', monthAgo)

      // V2: Plan distribution from user_subscription.
      // The column is plan_key, not plan. Under PostgREST the wrong name came back as a
      // 400 that this code swallowed, so the distribution always read 100% free.
      const { data: planData } = await supabase
        .from('user_subscription')
        .select('plan_key')

      const byPlan: Record<string, number> = { free: 0, pro: 0, premium: 0 }
      planData?.forEach((p) => {
        byPlan[p.plan_key] = (byPlan[p.plan_key] || 0) + 1
      })
      byPlan.free = (totalUsers || 0) - (byPlan.pro || 0) - (byPlan.premium || 0)

      // V2: Habit stats from habit table
      const { count: totalHabits } = await supabase
        .from('habit')
        .select('*', { count: 'exact', head: true })

      const { count: activeHabits } = await supabase
        .from('habit')
        .select('*', { count: 'exact', head: true })
        .eq('is_active', true)

      // V2: Completions from habit_completion table (all records are completions)
      const { count: completionsToday } = await supabase
        .from('habit_completion')
        .select('*', { count: 'exact', head: true })
        .gte('created_at', `${today}T00:00:00Z`)

      const { count: completionsWeek } = await supabase
        .from('habit_completion')
        .select('*', { count: 'exact', head: true })
        .gte('created_at', weekAgo)

      const { count: completionsMonth } = await supabase
        .from('habit_completion')
        .select('*', { count: 'exact', head: true })
        .gte('created_at', monthAgo)

      // V2: Revenue from payment_order table
      const { data: revenueData } = await supabase
        .from('payment_order')
        .select('amount, plan, created_at')
        .eq('status', 'paid')

      let totalRevenue = 0
      let thisMonthRevenue = 0
      let lastMonthRevenue = 0
      const revenueByPlan: Record<string, number> = {}

      const thisMonthStart = new Date(now.getFullYear(), now.getMonth(), 1).toISOString()
      const lastMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1).toISOString()
      const lastMonthEnd = new Date(now.getFullYear(), now.getMonth(), 0).toISOString()

      revenueData?.forEach((order) => {
        totalRevenue += order.amount
        revenueByPlan[order.plan] = (revenueByPlan[order.plan] || 0) + order.amount
        if (order.created_at >= thisMonthStart) thisMonthRevenue += order.amount
        if (order.created_at >= lastMonthStart && order.created_at <= lastMonthEnd) {
          lastMonthRevenue += order.amount
        }
      })

      return {
        success: true,
        data: {
          users: {
            total: totalUsers || 0,
            active_today: 0, // Would need session tracking
            active_week: 0,
            active_month: 0,
            new_today: newToday || 0,
            new_week: newWeek || 0,
            new_month: newMonth || 0,
            by_plan: byPlan,
          },
          habits: {
            total: totalHabits || 0,
            active: activeHabits || 0,
            completions_today: completionsToday || 0,
            completions_week: completionsWeek || 0,
            completions_month: completionsMonth || 0,
            avg_per_user: totalUsers ? Math.round((activeHabits || 0) / totalUsers) : 0,
          },
          revenue: {
            total: totalRevenue,
            this_month: thisMonthRevenue,
            last_month: lastMonthRevenue,
            by_plan: revenueByPlan,
            ad_revenue: 0, // Would come from ad service
          },
          engagement: {
            avg_daily_active: 0,
            avg_session_duration: 0,
            retention_7day: 0,
            retention_30day: 0,
          },
        },
      }
    } catch (error) {
      console.error('Error fetching analytics:', error)
      return { success: false, error: 'Failed to fetch analytics' }
    }
  },


  // ============================================
  // SYSTEM SETTINGS
  // ============================================

  /**
   * Get all system settings
   */
  async getSettings(category?: string): Promise<ServiceResult<SystemSettings[]>> {
    try {
      const supabase = getServiceClient()

      let query = supabase.from('system_settings').select('*')

      if (category) {
        query = query.eq('category', category)
      }

      const { data, error } = await query.order('category').order('key')

      if (error) throw error

      return { success: true, data: data || [] }
    } catch (error) {
      console.error('Error fetching settings:', error)
      return { success: false, error: 'Failed to fetch settings' }
    }
  },

  /**
   * Update a system setting
   */
  async updateSetting(
    adminId: string,
    key: string,
    value: string
  ): Promise<ServiceResult<SystemSettings>> {
    try {
      const supabase = getServiceClient()

      const { data, error } = await supabase
        .from('system_settings')
        .update({
          value,
          updated_at: new Date().toISOString(),
          updated_by: adminId,
        })
        .eq('key', key)
        .select()
        .single()

      if (error) throw error

      await this.logAction(adminId, 'update_setting', 'setting', key, { value })

      return { success: true, data }
    } catch (error) {
      console.error('Error updating setting:', error)
      return { success: false, error: 'Failed to update setting' }
    }
  },

  /**
   * Create a new system setting
   */
  async createSetting(
    adminId: string,
    setting: {
      key: string
      value: string
      description?: string
      category: string
      is_public?: boolean
    }
  ): Promise<ServiceResult<SystemSettings>> {
    try {
      const supabase = getServiceClient()

      const { data, error } = await supabase
        .from('system_settings')
        .insert({
          ...setting,
          is_public: setting.is_public ?? false,
          updated_by: adminId,
        })
        .select()
        .single()

      if (error) throw error

      await this.logAction(adminId, 'create_setting', 'setting', setting.key, setting)

      return { success: true, data }
    } catch (error) {
      console.error('Error creating setting:', error)
      return { success: false, error: 'Failed to create setting' }
    }
  },


  // ============================================
  // BADGE MANAGEMENT
  // ============================================

  /**
   * Get all badges (V2: achievement_definition table)
   */
  async getBadges(): Promise<ServiceResult<Badge[]>> {
    try {
      const supabase = getServiceClient()

      const { data, error } = await supabase
        .from('achievement_definition')
        .select('*')
        .order('category')
        .order('sort_order')

      if (error) throw error

      return { success: true, data: data || [] }
    } catch (error) {
      console.error('Error fetching badges:', error)
      return { success: false, error: 'Failed to fetch badges' }
    }
  },

  /**
   * Create a new badge (V2: achievement_definition table)
   */
  async createBadge(
    adminId: string,
    badge: Omit<Badge, 'id' | 'created_at'>
  ): Promise<ServiceResult<Badge>> {
    try {
      const supabase = getServiceClient()

      const { data, error } = await supabase
        .from('achievement_definition')
        .insert(badge)
        .select()
        .single()

      if (error) throw error

      await this.logAction(adminId, 'create_badge', 'achievement_definition', data.id, { name: badge.name })

      return { success: true, data }
    } catch (error) {
      console.error('Error creating badge:', error)
      return { success: false, error: 'Failed to create badge' }
    }
  },

  /**
   * Update a badge (V2: achievement_definition table)
   */
  async updateBadge(
    adminId: string,
    badgeId: string,
    updates: Partial<Omit<Badge, 'id' | 'created_at'>>
  ): Promise<ServiceResult<Badge>> {
    try {
      const supabase = getServiceClient()

      const { data, error } = await supabase
        .from('achievement_definition')
        .update(updates)
        .eq('id', badgeId)
        .select()
        .single()

      if (error) throw error

      await this.logAction(adminId, 'update_badge', 'achievement_definition', badgeId, updates)

      return { success: true, data }
    } catch (error) {
      console.error('Error updating badge:', error)
      return { success: false, error: 'Failed to update badge' }
    }
  },

  /**
   * Delete a badge (V2: achievement_definition table)
   */
  async deleteBadge(adminId: string, badgeId: string): Promise<ServiceResult<void>> {
    try {
      const supabase = getServiceClient()

      // Soft delete by setting is_active = false
      const { error } = await supabase
        .from('achievement_definition')
        .update({ is_active: false })
        .eq('id', badgeId)

      if (error) throw error

      await this.logAction(adminId, 'delete_badge', 'achievement_definition', badgeId)

      return { success: true }
    } catch (error) {
      console.error('Error deleting badge:', error)
      return { success: false, error: 'Failed to delete badge' }
    }
  },

  /**
   * Award badge to user (V2: user_achievement table)
   */
  async awardBadgeToUser(
    adminId: string,
    userId: string,
    badgeKey: string
  ): Promise<ServiceResult<void>> {
    try {
      const supabase = getServiceClient()

      // Check if already has badge
      const { data: existing } = await supabase
        .from('user_achievement')
        .select('id')
        .eq('user_id', userId)
        .eq('achievement_key', badgeKey)
        .single()

      if (existing) {
        return { success: false, error: 'User already has this badge' }
      }

      const { error } = await supabase
        .from('user_achievement')
        .insert({
          user_id: userId,
          achievement_key: badgeKey,
        })

      if (error) throw error

      await this.logAction(adminId, 'award_badge', 'user', userId, { badgeKey })

      return { success: true }
    } catch (error) {
      console.error('Error awarding badge:', error)
      return { success: false, error: 'Failed to award badge' }
    }
  },


  // ============================================
  // AUDIT LOGGING
  // ============================================

  /**
   * Log an admin action (V2: user table for email lookup)
   */
  async logAction(
    adminId: string,
    action: string,
    targetType: string,
    targetId: string | null,
    details?: Record<string, unknown>,
    ipAddress?: string
  ): Promise<void> {
    try {
      const supabase = getServiceClient()

      // V2: Get admin email from user table
      const { data: admin } = await supabase
        .from('user')
        .select('email')
        .eq('id', adminId)
        .single()

      await supabase.from('audit_logs').insert({
        admin_id: adminId,
        admin_email: admin?.email || 'unknown',
        action,
        target_type: targetType,
        target_id: targetId,
        details,
        ip_address: ipAddress,
      })
    } catch (error) {
      // Log but don't fail the main operation
      console.error('Error logging admin action:', error)
    }
  },

  /**
   * Get audit logs
   */
  async getAuditLogs(
    page: number = 1,
    pageSize: number = 50,
    filters?: {
      adminId?: string
      action?: string
      targetType?: string
      startDate?: string
      endDate?: string
    }
  ): Promise<ServiceResult<PaginatedResult<AuditLog>>> {
    try {
      const supabase = getServiceClient()
      const offset = (page - 1) * pageSize

      let query = supabase
        .from('audit_logs')
        .select('*', { count: 'exact' })

      if (filters?.adminId) {
        query = query.eq('admin_id', filters.adminId)
      }
      if (filters?.action) {
        query = query.eq('action', filters.action)
      }
      if (filters?.targetType) {
        query = query.eq('target_type', filters.targetType)
      }
      if (filters?.startDate) {
        query = query.gte('created_at', filters.startDate)
      }
      if (filters?.endDate) {
        query = query.lte('created_at', filters.endDate)
      }

      query = query
        .order('created_at', { ascending: false })
        .range(offset, offset + pageSize - 1)

      const { data, error, count } = await query

      if (error) throw error

      return {
        success: true,
        data: {
          data: data || [],
          total: count || 0,
          page,
          pageSize,
          totalPages: Math.ceil((count || 0) / pageSize),
        },
      }
    } catch (error) {
      console.error('Error fetching audit logs:', error)
      return { success: false, error: 'Failed to fetch audit logs' }
    }
  },

  // ============================================
  // CONTENT MODERATION
  // ============================================

  /**
   * Get reported content
   */
  async getReportedContent(
    page: number = 1,
    pageSize: number = 20,
    status?: 'pending' | 'reviewed' | 'actioned'
  ): Promise<ServiceResult<PaginatedResult<{
    id: string
    reporter_id: string
    content_type: string
    content_id: string
    reason: string
    status: string
    created_at: string
  }>>> {
    try {
      const supabase = getServiceClient()
      const offset = (page - 1) * pageSize

      let query = supabase
        .from('content_reports')
        .select('*', { count: 'exact' })

      if (status) {
        query = query.eq('status', status)
      }

      query = query
        .order('created_at', { ascending: false })
        .range(offset, offset + pageSize - 1)

      const { data, error, count } = await query

      if (error) throw error

      return {
        success: true,
        data: {
          data: data || [],
          total: count || 0,
          page,
          pageSize,
          totalPages: Math.ceil((count || 0) / pageSize),
        },
      }
    } catch (error) {
      console.error('Error fetching reported content:', error)
      return { success: false, error: 'Failed to fetch reports' }
    }
  },

  /**
   * Review reported content
   */
  async reviewReport(
    adminId: string,
    reportId: string,
    action: 'dismiss' | 'warn' | 'remove' | 'ban',
    notes?: string
  ): Promise<ServiceResult<void>> {
    try {
      const supabase = getServiceClient()

      const { error } = await supabase
        .from('content_reports')
        .update({
          status: 'actioned',
          reviewed_by: adminId,
          reviewed_at: new Date().toISOString(),
          action_taken: action,
          admin_notes: notes,
        })
        .eq('id', reportId)

      if (error) throw error

      await this.logAction(adminId, 'review_report', 'report', reportId, { action, notes })

      return { success: true }
    } catch (error) {
      console.error('Error reviewing report:', error)
      return { success: false, error: 'Failed to review report' }
    }
  },

  // ============================================
  // BROADCAST / ANNOUNCEMENTS
  // ============================================

  /**
   * Send announcement to all users
   */
  async sendAnnouncement(
    adminId: string,
    announcement: {
      title: string
      message: string
      type: 'info' | 'warning' | 'success'
      target?: 'all' | 'free' | 'pro' | 'premium'
      expiresAt?: string
    }
  ): Promise<ServiceResult<{ id: string }>> {
    try {
      const supabase = getServiceClient()

      const { data, error } = await supabase
        .from('announcements')
        .insert({
          ...announcement,
          created_by: adminId,
          is_active: true,
        })
        .select('id')
        .single()

      if (error) throw error

      await this.logAction(adminId, 'send_announcement', 'announcement', data.id, announcement)

      return { success: true, data: { id: data.id } }
    } catch (error) {
      console.error('Error sending announcement:', error)
      return { success: false, error: 'Failed to send announcement' }
    }
  },
}
