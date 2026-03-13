/**
 * Auth Service (V2 Schema)
 * Following HABITOS_MASTER_ARCHITECTURE.md - Section 5.1 Business Logic Layer
 */

import { createClient } from '@supabase/supabase-js'
import { User, Session } from '@supabase/supabase-js'
import { env } from '@/lib/config/env'
import { validate, loginSchema, signupSchema, type LoginInput, type SignupInput } from '@/lib/validation'

// ============================================
// TYPES
// ============================================

export type UserPlan = 'free' | 'pro' | 'premium'

export interface AuthUser {
  id: string
  email: string
  fullName: string | null
  avatarUrl: string | null
  plan: UserPlan
  isAdmin: boolean
  createdAt: string
}

export interface AuthResult {
  success: boolean
  user?: AuthUser
  session?: Session
  error?: string
}

export interface TokenValidationResult {
  valid: boolean
  user?: User
  error?: string
}

export interface PlanCheckResult {
  allowed: boolean
  plan: UserPlan
  reason?: string
}

// ============================================
// HELPER FUNCTIONS
// ============================================

// None needed for V2 schema (no username column)

// ============================================
// SUPABASE CLIENT (Server-side with service role)
// ============================================

function getServiceClient() {
  if (!env.SUPABASE_SERVICE_KEY) {
    throw new Error('SUPABASE_SERVICE_ROLE_KEY is required for auth service')
  }
  return createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_KEY, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  })
}

// ============================================
// AUTH SERVICE
// ============================================

export const authService = {
  /**
   * Validate a JWT token and return the user
   */
  async validateToken(token: string): Promise<TokenValidationResult> {
    try {
      const supabase = getServiceClient()
      const { data, error } = await supabase.auth.getUser(token)

      if (error) {
        return { valid: false, error: error.message }
      }

      if (!data.user) {
        return { valid: false, error: 'No user found' }
      }

      return { valid: true, user: data.user }
    } catch (error) {
      console.error('Token validation error:', error)
      return { valid: false, error: 'Token validation failed' }
    }
  },

  /**
   * Get user by ID with profile data (V2 schema)
   */
  async getUserById(userId: string): Promise<AuthUser | null> {
    try {
      const supabase = getServiceClient()

      // Get user and profile from v2 tables
      const { data: user, error: userError } = await supabase
        .from('user')
        .select('id, email, created_at')
        .eq('id', userId)
        .single()

      if (userError || !user) {
        // User doesn't exist - create it
        if (userError?.code === 'PGRST116') {
          const { data: authData } = await supabase.auth.admin.getUserById(userId)
          if (authData?.user) {
            const email = authData.user.email || ''
            const fullName = authData.user.user_metadata?.full_name || email.split('@')[0]
            
            // Create user
            await supabase.from('user').upsert({
              id: userId,
              email,
              created_at: new Date().toISOString(),
            })

            // Create user_profile (V2 schema - no username) with onboarding fields
            await supabase.from('user_profile').upsert({
              user_id: userId,
              display_name: fullName,
              timezone: 'UTC',
              is_public: true,
              // Initialize onboarding fields for new users
              onboarding_completed: false,
              onboarding_completed_at: null,
              tutorial_completed: false,
              tutorial_completed_at: null,
              onboarding_version: null,
            }, { onConflict: 'user_id' })

            // Create reward_balance
            await supabase.from('reward_balance').upsert({
              user_id: userId,
              xp: 0,
              total_xp: 0,
              coins: 100,
              gems: 0,
              level: 1,
              version: 1,
            }, { onConflict: 'user_id' })

            // Create user_setting
            await supabase.from('user_setting').upsert({
              user_id: userId,
              theme: 'system',
              language: 'en',
              notifications_enabled: true,
            }, { onConflict: 'user_id' })

            return {
              id: userId,
              email,
              fullName,
              avatarUrl: null,
              plan: 'free',
              isAdmin: false,
              createdAt: new Date().toISOString(),
            }
          }
        }
        console.error('User fetch error:', userError)
        return null
      }

      // Get profile
      const { data: profile } = await supabase
        .from('user_profile')
        .select('display_name, avatar_url')
        .eq('user_id', userId)
        .single()

      // Get subscription for plan (V2: uses plan_key directly)
      const { data: subscription } = await supabase
        .from('user_subscription')
        .select('plan_key')
        .eq('user_id', userId)
        .eq('status', 'active')
        .single()

      // Check if user is admin
      const isAdmin = await this.isAdmin(userId)

      const plan = (subscription?.plan_key as UserPlan) || 'free'

      return {
        id: user.id,
        email: user.email,
        fullName: profile?.display_name || null,
        avatarUrl: profile?.avatar_url || null,
        plan,
        isAdmin,
        createdAt: user.created_at,
      }
    } catch (error) {
      console.error('Get user error:', error)
      return null
    }
  },

  /**
   * Get user's current plan (V2 schema - uses plan_key directly)
   */
  async getUserPlan(userId: string): Promise<UserPlan> {
    try {
      const supabase = getServiceClient()
      const { data, error } = await supabase
        .from('user_subscription')
        .select('plan_key')
        .eq('user_id', userId)
        .eq('status', 'active')
        .single()

      if (error || !data) {
        return 'free'
      }

      return (data.plan_key as UserPlan) || 'free'
    } catch (error) {
      console.error('Get plan error:', error)
      return 'free'
    }
  },

  /**
   * Check if user is an admin (V2 schema)
   */
  async isAdmin(userId: string): Promise<boolean> {
    try {
      const supabase = getServiceClient()
      const { data, error } = await supabase
        .from('user_admin_role')
        .select('id')
        .eq('user_id', userId)
        .single()

      return !error && !!data
    } catch (error) {
      return false
    }
  },

  /**
   * Check if user is admin by email
   */
  async isAdminByEmail(email: string): Promise<boolean> {
    const allowedEmails = process.env.ALLOWED_ADMIN_EMAILS?.split(',').map((e) =>
      e.trim().toLowerCase()
    ) || []
    return allowedEmails.includes(email.toLowerCase())
  },

  /**
   * Check if user's plan allows a specific feature
   */
  async checkPlanAccess(userId: string, feature: string): Promise<PlanCheckResult> {
    const plan = await this.getUserPlan(userId)

    const featureAccess: Record<string, UserPlan[]> = {
      'habits.read': ['free', 'pro', 'premium'],
      'habits.create': ['free', 'pro', 'premium'],
      'habits.update': ['free', 'pro', 'premium'],
      'habits.delete': ['free', 'pro', 'premium'],
      'dashboard.view': ['free', 'pro', 'premium'],
      'analytics.advanced': ['pro', 'premium'],
      'habits.unlimited': ['pro', 'premium'],
      'export.data': ['pro', 'premium'],
      'themes.custom': ['pro', 'premium'],
      'api.access': ['premium'],
      'priority.support': ['premium'],
      'white.label': ['premium'],
    }

    const allowedPlans = featureAccess[feature]

    if (!allowedPlans) {
      return { allowed: false, plan, reason: 'Unknown feature' }
    }

    if (allowedPlans.includes(plan)) {
      return { allowed: true, plan }
    }

    return {
      allowed: false,
      plan,
      reason: `Feature "${feature}" requires ${allowedPlans[0]} plan or higher`,
    }
  },

  /**
   * Check habit limits for user's plan (V2 schema)
   */
  async checkHabitLimit(userId: string): Promise<PlanCheckResult> {
    const plan = await this.getUserPlan(userId)

    const limits: Record<UserPlan, number> = {
      free: 12,
      pro: 50,
      premium: -1,
    }

    const limit = limits[plan]

    if (limit === -1) {
      return { allowed: true, plan }
    }

    const supabase = getServiceClient()
    const { count, error } = await supabase
      .from('habit')
      .select('*', { count: 'exact', head: true })
      .eq('user_id', userId)
      .eq('is_active', true)
      .eq('is_deleted', false)

    if (error) {
      console.error('Habit count error:', error)
      return { allowed: false, plan, reason: 'Failed to check habit count' }
    }

    if ((count || 0) >= limit) {
      return {
        allowed: false,
        plan,
        reason: `You have reached the ${limit} habit limit for ${plan} plan`,
      }
    }

    return { allowed: true, plan }
  },

  /**
   * Create user profile after signup (V2 schema - no username column)
   */
  async createProfile(userId: string, email: string, fullName: string): Promise<boolean> {
    try {
      const supabase = getServiceClient()

      // Create user
      await supabase.from('user').upsert({
        id: userId,
        email,
        created_at: new Date().toISOString(),
      }, { onConflict: 'id' })

      // Create user_profile (V2 schema - no username) with onboarding fields
      await supabase.from('user_profile').upsert({
        user_id: userId,
        display_name: fullName,
        timezone: 'UTC',
        is_public: true,
        // Initialize onboarding fields for new users
        onboarding_completed: false,
        onboarding_completed_at: null,
        tutorial_completed: false,
        tutorial_completed_at: null,
        onboarding_version: null,
      }, { onConflict: 'user_id' })

      // Initialize reward_balance
      await supabase.from('reward_balance').upsert({
        user_id: userId,
        xp: 0,
        total_xp: 0,
        coins: 100,
        gems: 0,
        level: 1,
        version: 1,
      }, { onConflict: 'user_id' })

      // Initialize user_setting
      await supabase.from('user_setting').upsert({
        user_id: userId,
        theme: 'system',
        language: 'en',
        notifications_enabled: true,
      }, { onConflict: 'user_id' })

      return true
    } catch (error) {
      console.error('Create profile error:', error)
      return false
    }
  },

  /**
   * Update user's last login timestamp
   */
  async updateLastLogin(userId: string): Promise<void> {
    try {
      const supabase = getServiceClient()
      await supabase
        .from('user')
        .update({ last_login_at: new Date().toISOString() })
        .eq('id', userId)
    } catch (error) {
      console.error('Update last login error:', error)
    }
  },

  /**
   * Revoke all sessions for a user
   */
  async revokeAllSessions(userId: string): Promise<boolean> {
    try {
      const supabase = getServiceClient()
      const { error } = await supabase.auth.admin.signOut(userId, 'global')

      if (error) {
        console.error('Session revocation error:', error)
        return false
      }

      return true
    } catch (error) {
      console.error('Revoke sessions error:', error)
      return false
    }
  },

  /**
   * Ban a user
   */
  async banUser(userId: string, reason: string): Promise<boolean> {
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

      if (error) {
        console.error('Ban user error:', error)
        return false
      }

      await this.revokeAllSessions(userId)
      return true
    } catch (error) {
      console.error('Ban user error:', error)
      return false
    }
  },

  /**
   * Check if user is banned
   */
  async isBanned(userId: string): Promise<boolean> {
    try {
      const supabase = getServiceClient()
      const { data, error } = await supabase
        .from('user')
        .select('is_banned')
        .eq('id', userId)
        .single()

      if (error || !data) {
        return false
      }

      return data.is_banned === true
    } catch (error) {
      return false
    }
  },

  /**
   * Validate login input
   */
  validateLoginInput(data: unknown): { valid: boolean; data?: LoginInput; errors?: string[] } {
    const result = validate(loginSchema, data)
    if (result.success) {
      return { valid: true, data: result.data }
    }
    return { valid: false, errors: result.errors }
  },

  /**
   * Validate signup input
   */
  validateSignupInput(data: unknown): { valid: boolean; data?: SignupInput; errors?: string[] } {
    const result = validate(signupSchema, data)
    if (result.success) {
      return { valid: true, data: result.data }
    }
    return { valid: false, errors: result.errors }
  },
}
