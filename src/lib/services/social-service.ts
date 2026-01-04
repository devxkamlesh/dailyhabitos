/**
 * Social Service
 * Handles friends, leaderboards, and social features
 * Updated for Database v2 Schema
 * 
 * V2 Table Mapping:
 * - friends → friendship
 * - friend_requests → friendship (with status='pending')
 * - profiles → user + user_profile
 * - user_rewards → reward_balance
 * - habits → habit
 * - habit_logs → habit_completion
 * - blocked_users → friendship (with status='blocked')
 * 
 * PERFORMANCE FIX: Added default limits to prevent unbounded result sets
 */

import { createClient, createServiceClient } from '@/lib/supabase/server'

// PERFORMANCE FIX: Default limits to prevent unbounded result sets
const DEFAULT_LIMITS = {
  FRIENDS: 500,           // Max friends per user
  FRIEND_REQUESTS: 100,   // Max pending requests
  LEADERBOARD: 100,       // Max leaderboard entries
  SEARCH_RESULTS: 20,     // Max search results
  BLOCKED_USERS: 200,     // Max blocked users
} as const

// Helper: Local date formatting (not UTC)
function getLocalDateString(date: Date = new Date()): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

export interface Friend {
  id: string
  friend_id: string
  status: 'pending' | 'accepted' | 'blocked'
  created_at: string
  friend: {
    id: string
    username: string | null
    display_name: string | null
    avatar_url: string | null
  }
}

export interface LeaderboardEntry {
  user_id: string
  username: string | null
  display_name: string | null
  avatar_url: string | null
  total_xp: number
  level: number
  current_streak: number
  rank: number
  plan?: 'free' | 'pro' | 'premium'
}

export interface FriendRequest {
  id: string
  from_user_id: string
  to_user_id: string
  status: 'pending' | 'accepted' | 'rejected'
  created_at: string
  from_user: {
    id: string
    display_name: string | null
    avatar_url: string | null
  }
}

export const SocialService = {
  // ==================== FRIENDS ====================

  /**
   * V2: Uses friendship table with status='accepted'
   * Fetches profiles separately since FK is to user table, not user_profile
   * PERFORMANCE FIX: Added limit to prevent unbounded result sets
   */
  async getFriends(userId: string, limit: number = DEFAULT_LIMITS.FRIENDS): Promise<Friend[]> {
    const supabase = await createClient()

    // First get friendships with limit
    const { data: friendships, error } = await supabase
      .from('friendship')
      .select('id, friend_id, status, created_at')
      .eq('user_id', userId)
      .eq('status', 'accepted')
      .order('created_at', { ascending: false })
      .limit(limit)

    if (error) throw error
    if (!friendships || friendships.length === 0) return []

    // Get friend profiles separately
    const friendIds = friendships.map(f => f.friend_id)
    const { data: profiles } = await supabase
      .from('user_profile')
      .select('user_id, username, display_name, avatar_url')
      .in('user_id', friendIds)

    const profileMap = new Map((profiles || []).map(p => [p.user_id, p]))
    
    // Transform to match Friend interface
    return friendships.map(item => {
      const profile = profileMap.get(item.friend_id)
      return {
        id: item.id,
        friend_id: item.friend_id,
        status: item.status as 'pending' | 'accepted' | 'blocked',
        created_at: item.created_at,
        friend: {
          id: item.friend_id,
          username: profile?.username || null,
          display_name: profile?.display_name || null,
          avatar_url: profile?.avatar_url || null,
        }
      }
    })
  },

  /**
   * V2: Uses friendship table with status='pending' where current user is friend_id
   * Fetches profiles separately since FK is to user table, not user_profile
   * PERFORMANCE FIX: Added limit to prevent unbounded result sets
   */
  async getFriendRequests(userId: string, limit: number = DEFAULT_LIMITS.FRIEND_REQUESTS): Promise<FriendRequest[]> {
    const supabase = await createClient()

    // First get pending requests with limit
    const { data: requests, error } = await supabase
      .from('friendship')
      .select('id, user_id, friend_id, status, created_at')
      .eq('friend_id', userId)
      .eq('status', 'pending')
      .order('created_at', { ascending: false })
      .limit(limit)

    if (error) throw error
    if (!requests || requests.length === 0) return []

    // Get requester profiles separately
    const requesterIds = requests.map(r => r.user_id)
    const { data: profiles } = await supabase
      .from('user_profile')
      .select('user_id, display_name, avatar_url')
      .in('user_id', requesterIds)

    const profileMap = new Map((profiles || []).map(p => [p.user_id, p]))
    
    // Transform to match FriendRequest interface
    return requests.map(item => {
      const profile = profileMap.get(item.user_id)
      return {
        id: item.id,
        from_user_id: item.user_id,
        to_user_id: item.friend_id,
        status: item.status as 'pending' | 'accepted' | 'rejected',
        created_at: item.created_at,
        from_user: {
          id: item.user_id,
          display_name: profile?.display_name || null,
          avatar_url: profile?.avatar_url || null,
        }
      }
    })
  },

  /**
   * Get requests the user has SENT (where user is user_id and status is pending)
   * PERFORMANCE FIX: Added limit to prevent unbounded result sets
   */
  async getSentRequests(userId: string, limit: number = DEFAULT_LIMITS.FRIEND_REQUESTS): Promise<Array<{
    id: string
    to_user_id: string
    status: string
    created_at: string
    to_user: {
      id: string
      display_name: string | null
      avatar_url: string | null
    }
  }>> {
    const supabase = await createClient()

    // Get sent requests with limit
    const { data: requests, error } = await supabase
      .from('friendship')
      .select('id, user_id, friend_id, status, created_at')
      .eq('user_id', userId)
      .eq('status', 'pending')
      .order('created_at', { ascending: false })
      .limit(limit)

    if (error) throw error
    if (!requests || requests.length === 0) return []

    // Get recipient profiles separately
    const recipientIds = requests.map(r => r.friend_id)
    const { data: profiles } = await supabase
      .from('user_profile')
      .select('user_id, display_name, avatar_url')
      .in('user_id', recipientIds)

    const profileMap = new Map((profiles || []).map(p => [p.user_id, p]))
    
    return requests.map(item => {
      const profile = profileMap.get(item.friend_id)
      return {
        id: item.id,
        to_user_id: item.friend_id,
        status: item.status,
        created_at: item.created_at,
        to_user: {
          id: item.friend_id,
          display_name: profile?.display_name || null,
          avatar_url: profile?.avatar_url || null,
        }
      }
    })
  },

  /**
   * V2: Creates friendship record with status='pending'
   */
  async sendFriendRequest(fromUserId: string, toUserIdOrEmail: string): Promise<{ success: boolean; error?: string }> {
    const supabase = await createClient()

    // Find user by ID or email
    let toUserId = toUserIdOrEmail
    if (toUserIdOrEmail.includes('@')) {
      const { data: user } = await supabase
        .from('user')
        .select('id')
        .eq('email', toUserIdOrEmail)
        .single()

      if (!user) return { success: false, error: 'User not found' }
      toUserId = user.id
    }

    // Prevent self-friend
    if (fromUserId === toUserId) {
      return { success: false, error: 'Cannot send friend request to yourself' }
    }

    // Check if already friends or request exists (in either direction)
    const { data: existing } = await supabase
      .from('friendship')
      .select('id, status, user_id, friend_id')
      .or(`and(user_id.eq.${fromUserId},friend_id.eq.${toUserId}),and(user_id.eq.${toUserId},friend_id.eq.${fromUserId})`)

    if (existing && existing.length > 0) {
      const record = existing[0]
      if (record.status === 'accepted') return { success: false, error: 'Already friends' }
      if (record.status === 'pending') {
        // If the other user already sent us a request, auto-accept it
        if (record.user_id === toUserId && record.friend_id === fromUserId) {
          // Accept their request instead
          await supabase
            .from('friendship')
            .update({ status: 'accepted', updated_at: new Date().toISOString() })
            .eq('id', record.id)
          
          // Create reverse friendship
          await supabase.from('friendship').insert({
            user_id: fromUserId,
            friend_id: toUserId,
            status: 'accepted',
          })
          
          return { success: true }
        }
        return { success: false, error: 'Request already sent' }
      }
      if (record.status === 'blocked') return { success: false, error: 'Cannot send request' }
      if (record.status === 'rejected') {
        // Allow re-sending after rejection - delete old record first
        await supabase.from('friendship').delete().eq('id', record.id)
      }
    }

    // Create request
    const { error } = await supabase.from('friendship').insert({
      user_id: fromUserId,
      friend_id: toUserId,
      status: 'pending',
    })

    if (error) {
      console.error('Failed to create friend request:', error)
      throw error
    }
    return { success: true }
  },

  /**
   * V2: Updates friendship status to 'accepted' and creates reverse record
   */
  async acceptFriendRequest(userId: string, requestId: string): Promise<{ success: boolean }> {
    const supabase = await createClient()

    // Get the request
    const { data: request } = await supabase
      .from('friendship')
      .select('*')
      .eq('id', requestId)
      .eq('friend_id', userId)
      .eq('status', 'pending')
      .single()

    if (!request) return { success: false }

    // Update request status
    await supabase
      .from('friendship')
      .update({ status: 'accepted', updated_at: new Date().toISOString() })
      .eq('id', requestId)

    // Create reverse friendship
    await supabase.from('friendship').insert({
      user_id: userId,
      friend_id: request.user_id,
      status: 'accepted',
    })

    return { success: true }
  },

  /**
   * V2: Updates friendship status to 'rejected' or deletes if canceling own request
   */
  async declineFriendRequest(userId: string, requestId: string): Promise<{ success: boolean }> {
    const supabase = await createClient()

    // First check if this is a request TO the user (decline) or FROM the user (cancel)
    const { data: request } = await supabase
      .from('friendship')
      .select('user_id, friend_id, status')
      .eq('id', requestId)
      .eq('status', 'pending')
      .single()

    if (!request) return { success: false }

    // If user is the recipient (friend_id), mark as rejected
    if (request.friend_id === userId) {
      const { error } = await supabase
        .from('friendship')
        .update({ status: 'rejected', updated_at: new Date().toISOString() })
        .eq('id', requestId)

      if (error) throw error
      return { success: true }
    }

    // If user is the sender (user_id), delete the request (cancel)
    if (request.user_id === userId) {
      const { error } = await supabase
        .from('friendship')
        .delete()
        .eq('id', requestId)

      if (error) throw error
      return { success: true }
    }

    return { success: false }
  },

  /**
   * V2: Deletes both friendship records
   */
  async removeFriend(userId: string, friendId: string): Promise<{ success: boolean }> {
    const supabase = await createClient()

    await supabase
      .from('friendship')
      .delete()
      .or(`and(user_id.eq.${userId},friend_id.eq.${friendId}),and(user_id.eq.${friendId},friend_id.eq.${userId})`)

    return { success: true }
  },

  async searchUsers(userId: string, query: string): Promise<Array<{
    id: string
    display_name: string | null
    username: string | null
    avatar_url: string | null
    is_friend: boolean
    has_pending_request: boolean
  }>> {
    const supabase = await createClient()

    // V2: Try RPC first, fallback to direct query
    try {
      const { data, error } = await supabase.rpc('search_users', {
        searcher_id: userId,
        search_query: query,
        result_limit: 20,
      })

      if (!error && data) return data
    } catch {
      // RPC may not exist
    }

    // Fallback: Direct query on user_profile (search by display_name or username)
    const { data: profiles } = await supabase
      .from('user_profile')
      .select('user_id, username, display_name, avatar_url')
      .or(`display_name.ilike.%${query}%,username.ilike.%${query}%`)
      .neq('user_id', userId)
      .limit(20)

    if (!profiles || profiles.length === 0) return []

    // Get friendships for these users
    const profileIds = profiles.map(p => p.user_id)
    const { data: friendships } = await supabase
      .from('friendship')
      .select('friend_id, user_id, status')
      .or(`and(user_id.eq.${userId},friend_id.in.(${profileIds.join(',')})),and(friend_id.eq.${userId},user_id.in.(${profileIds.join(',')}))`)

    // Build a map of user_id -> status
    const friendMap = new Map<string, string>()
    friendships?.forEach(f => {
      if (f.user_id === userId) {
        friendMap.set(f.friend_id, f.status)
      } else if (f.friend_id === userId) {
        friendMap.set(f.user_id, f.status)
      }
    })

    return profiles.map(p => ({
      id: p.user_id,
      display_name: p.display_name,
      username: p.username,
      avatar_url: p.avatar_url,
      is_friend: friendMap.get(p.user_id) === 'accepted',
      has_pending_request: friendMap.get(p.user_id) === 'pending',
    }))
  },

  /**
   * V2: Creates friendship with status='blocked'
   */
  async blockUser(userId: string, blockedUserId: string, reason?: string): Promise<{ success: boolean }> {
    const supabase = await createClient()

    // Remove existing friendship
    await this.removeFriend(userId, blockedUserId)

    // Add blocked relationship
    const { error } = await supabase.from('friendship').insert({
      user_id: userId,
      friend_id: blockedUserId,
      status: 'blocked',
    })

    if (error && error.code !== '23505') throw error
    return { success: true }
  },

  async unblockUser(userId: string, blockedUserId: string): Promise<{ success: boolean }> {
    const supabase = await createClient()

    const { error } = await supabase
      .from('friendship')
      .delete()
      .eq('user_id', userId)
      .eq('friend_id', blockedUserId)
      .eq('status', 'blocked')

    if (error) throw error
    return { success: true }
  },

  async getBlockedUsers(userId: string): Promise<Array<{
    id: string
    blocked_user_id: string
    created_at: string
    user: { display_name: string | null; avatar_url: string | null }
  }>> {
    const supabase = await createClient()

    // First get blocked friendships
    const { data: blocked, error } = await supabase
      .from('friendship')
      .select('id, friend_id, created_at')
      .eq('user_id', userId)
      .eq('status', 'blocked')

    if (error) throw error
    if (!blocked || blocked.length === 0) return []

    // Get blocked user profiles separately
    const blockedIds = blocked.map(b => b.friend_id)
    const { data: profiles } = await supabase
      .from('user_profile')
      .select('user_id, display_name, avatar_url')
      .in('user_id', blockedIds)

    const profileMap = new Map((profiles || []).map(p => [p.user_id, p]))
    
    return blocked.map(item => {
      const profile = profileMap.get(item.friend_id)
      return {
        id: item.id,
        blocked_user_id: item.friend_id,
        created_at: item.created_at,
        user: {
          display_name: profile?.display_name || null,
          avatar_url: profile?.avatar_url || null,
        }
      }
    })
  },

  async getFriendStreak(userId: string, friendId: string): Promise<number> {
    const supabase = await createClient()

    try {
      const { data, error } = await supabase.rpc('get_friend_streak', {
        user1_id: userId,
        user2_id: friendId,
      })

      if (error) throw error
      return data || 0
    } catch {
      return 0
    }
  },

  /**
   * PERFORMANCE FIX: Batch fetch friend streaks instead of N+1 queries
   */
  async getFriendsWithStreaks(userId: string): Promise<Array<Friend & { friend_streak: number }>> {
    const supabase = await createClient()
    const friends = await this.getFriends(userId)
    
    if (friends.length === 0) return []

    // Batch fetch all friend streaks in one query using RPC if available
    const friendIds = friends.map(f => f.friend_id)
    
    // Try to get friend streaks via a batch approach
    // Since get_friend_streak is per-pair, we'll use a simpler approach:
    // Get mutual completion data for streak calculation
    try {
      const { data: streakData } = await supabase.rpc('get_friend_streaks_batch', {
        p_user_id: userId,
        p_friend_ids: friendIds,
      })
      
      if (streakData) {
        const streakMap = new Map<string, number>(
          (streakData as Array<{ friend_id: string; streak: number }>).map(s => [s.friend_id, s.streak])
        )
        return friends.map(friend => ({
          ...friend,
          friend_streak: streakMap.get(friend.friend_id) || 0,
        }))
      }
    } catch {
      // RPC may not exist, fall back to individual queries but with Promise.allSettled
    }

    // Fallback: Use Promise.all with error handling for individual failures
    const streakPromises = friends.map(friend => 
      this.getFriendStreak(userId, friend.friend_id)
        .catch(() => 0) // Return 0 on error
    )
    
    const streaks = await Promise.all(streakPromises)
    
    return friends.map((friend, index) => ({
      ...friend,
      friend_streak: streaks[index],
    }))
  },

  // ==================== LEADERBOARD ====================

  /**
   * V2: Uses reward_balance, user_profile, and user_subscription tables
   * Uses service client to bypass RLS for cross-user leaderboard queries
   */
  async getGlobalLeaderboard(limit = 100): Promise<LeaderboardEntry[]> {
    const supabase = createServiceClient()

    // First get reward_balance data
    const { data: rewardData, error: rewardError } = await supabase
      .from('reward_balance')
      .select('user_id, total_xp, level')
      .order('total_xp', { ascending: false })
      .limit(limit)

    if (rewardError) throw rewardError
    if (!rewardData || rewardData.length === 0) return []

    const userIds = rewardData.map(d => d.user_id)

    // Get profiles for users who want to be on leaderboard (including username)
    const { data: profileData } = await supabase
      .from('user_profile')
      .select('user_id, username, display_name, avatar_url, show_on_leaderboard')
      .in('user_id', userIds)

    const profileMap = new Map(profileData?.map(p => [p.user_id, p]) || [])

    // Get streak data
    const { data: streakData } = await supabase
      .from('habit_streak')
      .select('user_id, current_streak')
      .in('user_id', userIds)

    const streakMap = new Map<string, number>()
    streakData?.forEach(s => {
      const current = streakMap.get(s.user_id) || 0
      streakMap.set(s.user_id, Math.max(current, s.current_streak))
    })

    // Get subscription data
    const { data: subscriptionData } = await supabase
      .from('user_subscription')
      .select('user_id, plan_key')
      .in('user_id', userIds)
      .eq('status', 'active')

    const planMap = new Map<string, string>()
    subscriptionData?.forEach(s => {
      planMap.set(s.user_id, s.plan_key)
    })

    // Filter and map results
    let rank = 0
    return rewardData
      .filter(entry => {
        const profile = profileMap.get(entry.user_id)
        // Include if profile exists and show_on_leaderboard is true (or not set)
        return profile && profile.show_on_leaderboard !== false
      })
      .map(entry => {
        rank++
        const profile = profileMap.get(entry.user_id)
        return {
          user_id: entry.user_id,
          username: profile?.username || null,
          display_name: profile?.display_name || null,
          avatar_url: profile?.avatar_url || null,
          total_xp: entry.total_xp,
          level: entry.level,
          current_streak: streakMap.get(entry.user_id) || 0,
          rank,
          plan: (planMap.get(entry.user_id) || 'free') as 'free' | 'pro' | 'premium',
        }
      })
  },

  /**
   * V2: Uses friendship, reward_balance, user_profile, user_subscription tables
   * Uses service client to bypass RLS for cross-user leaderboard queries
   */
  async getFriendsLeaderboard(userId: string): Promise<LeaderboardEntry[]> {
    const supabase = createServiceClient()

    // Get friend IDs - need to check BOTH directions since friendship is directional
    const [friendsAsUser, friendsAsFriend] = await Promise.all([
      supabase
        .from('friendship')
        .select('friend_id')
        .eq('user_id', userId)
        .eq('status', 'accepted'),
      supabase
        .from('friendship')
        .select('user_id')
        .eq('friend_id', userId)
        .eq('status', 'accepted')
    ])

    const friendIds = new Set<string>()
    friendsAsUser.data?.forEach(f => friendIds.add(f.friend_id))
    friendsAsFriend.data?.forEach(f => friendIds.add(f.user_id))
    friendIds.add(userId) // Include self

    const friendIdsArray = Array.from(friendIds)

    // Get rewards for friends
    const { data, error } = await supabase
      .from('reward_balance')
      .select('user_id, total_xp, level')
      .in('user_id', friendIdsArray)
      .order('total_xp', { ascending: false })

    if (error) throw error
    if (!data || data.length === 0) return []

    // Get profiles (including username)
    const { data: profileData } = await supabase
      .from('user_profile')
      .select('user_id, username, display_name, avatar_url')
      .in('user_id', friendIdsArray)

    const profileMap = new Map(profileData?.map(p => [p.user_id, p]) || [])

    // Get streak data
    const { data: streakData } = await supabase
      .from('habit_streak')
      .select('user_id, current_streak')
      .in('user_id', friendIdsArray)

    const streakMap = new Map<string, number>()
    streakData?.forEach(s => {
      const current = streakMap.get(s.user_id) || 0
      streakMap.set(s.user_id, Math.max(current, s.current_streak))
    })

    // Get subscription data
    const { data: subscriptionData } = await supabase
      .from('user_subscription')
      .select('user_id, plan_key')
      .in('user_id', friendIdsArray)
      .eq('status', 'active')

    const planMap = new Map<string, string>()
    subscriptionData?.forEach(s => {
      planMap.set(s.user_id, s.plan_key)
    })

    return data.map((entry, index) => {
      const profile = profileMap.get(entry.user_id)
      return {
        user_id: entry.user_id,
        username: profile?.username || null,
        display_name: profile?.display_name || null,
        avatar_url: profile?.avatar_url || null,
        total_xp: entry.total_xp,
        level: entry.level,
        current_streak: streakMap.get(entry.user_id) || 0,
        rank: index + 1,
        plan: (planMap.get(entry.user_id) || 'free') as 'free' | 'pro' | 'premium',
      }
    })
  },

  async getUserRank(userId: string): Promise<{ global: number; friends: number }> {
    const supabase = createServiceClient()

    // Get user's XP
    const { data: userRewards } = await supabase
      .from('reward_balance')
      .select('total_xp')
      .eq('user_id', userId)
      .single()

    if (!userRewards) return { global: 0, friends: 0 }

    // Count users with more XP (global rank)
    const { count: globalRank } = await supabase
      .from('reward_balance')
      .select('*', { count: 'exact', head: true })
      .gt('total_xp', userRewards.total_xp)

    // Get friends leaderboard for friends rank
    const friendsLeaderboard = await this.getFriendsLeaderboard(userId)
    const friendsRank = friendsLeaderboard.findIndex((e) => e.user_id === userId) + 1

    return {
      global: (globalRank || 0) + 1,
      friends: friendsRank || 1,
    }
  },

  async getLeaderboardByTime(
    timeFilter: 'daily' | 'weekly' | 'monthly' | 'all_time',
    sortBy: 'xp' | 'streak' | 'level',
    limit = 100,
    offset = 0
  ): Promise<LeaderboardEntry[]> {
    const supabase = createServiceClient()

    try {
      const { data, error } = await supabase.rpc('get_leaderboard_by_time', {
        time_filter: timeFilter,
        sort_by: sortBy,
        result_limit: limit + offset,
      })

      if (error) throw error

      return (data || []).slice(offset).map((entry: {
        user_id: string
        display_name: string | null
        avatar_url: string | null
        total_xp: number
        current_streak: number
        level: number
        rank: number
        xp_gained: number
      }) => ({
        user_id: entry.user_id,
        display_name: entry.display_name,
        avatar_url: entry.avatar_url,
        total_xp: entry.total_xp,
        current_streak: entry.current_streak,
        level: entry.level,
        rank: entry.rank,
        xp_gained: entry.xp_gained,
      }))
    } catch {
      // Fallback to global leaderboard
      return this.getGlobalLeaderboard(limit)
    }
  },

  async searchLeaderboardUser(query: string, sortBy: 'xp' | 'streak' | 'level' = 'xp'): Promise<LeaderboardEntry[]> {
    const supabase = await createClient()

    try {
      const { data, error } = await supabase.rpc('search_leaderboard_user', {
        search_query: query,
        sort_by: sortBy,
      })

      if (error) throw error

      return (data || []).map((entry: {
        user_id: string
        display_name: string | null
        avatar_url: string | null
        total_xp: number
        current_streak: number
        level: number
        rank: number
      }) => ({
        user_id: entry.user_id,
        display_name: entry.display_name,
        avatar_url: entry.avatar_url,
        total_xp: entry.total_xp,
        current_streak: entry.current_streak,
        level: entry.level,
        rank: entry.rank,
      }))
    } catch {
      return []
    }
  },

  async getRankHistory(userId: string, days = 30): Promise<Array<{
    date: string
    rank_global: number | null
    rank_streak: number | null
    rank_level: number | null
  }>> {
    const supabase = await createClient()

    try {
      // V2: Try leaderboard_snapshot table
      const { data, error } = await supabase
        .from('leaderboard_snapshot')
        .select('snapshot_date, rank_xp, rank_streak, rank_level')
        .eq('user_id', userId)
        .order('snapshot_date', { ascending: false })
        .limit(days)

      if (error) throw error
      
      return (data || []).map(d => ({
        date: d.snapshot_date,
        rank_global: d.rank_xp,
        rank_streak: d.rank_streak,
        rank_level: d.rank_level,
      }))
    } catch {
      return []
    }
  },

  async checkRankMilestone(
    userId: string,
    rank: number,
    leaderboardType: 'global' | 'streak' | 'level'
  ): Promise<{ milestone_type: string; is_new: boolean } | null> {
    const supabase = await createClient()

    try {
      const { data, error } = await supabase.rpc('check_rank_milestone', {
        p_user_id: userId,
        p_rank: rank,
        p_leaderboard_type: leaderboardType,
      })

      if (error) throw error
      return data?.[0] || null
    } catch {
      return null
    }
  },

  async getUserRankMilestones(userId: string): Promise<Array<{
    id: string
    milestone_type: string
    leaderboard_type: string
    achieved_at: string
    rank_achieved: number
  }>> {
    const supabase = await createClient()

    try {
      const { data, error } = await supabase
        .from('rank_milestones')
        .select('*')
        .eq('user_id', userId)
        .order('achieved_at', { ascending: false })

      if (error) throw error
      return data || []
    } catch {
      return []
    }
  },

  /**
   * V2: Updates user_profile.is_public
   */
  async updateLeaderboardVisibility(userId: string, showOnLeaderboard: boolean): Promise<{ success: boolean }> {
    const supabase = await createClient()

    const { error } = await supabase
      .from('user_profile')
      .update({ is_public: showOnLeaderboard, updated_at: new Date().toISOString() })
      .eq('user_id', userId)

    if (error) throw error
    return { success: true }
  },

  async getPreviousRank(userId: string): Promise<{ global: number | null; streak: number | null; level: number | null }> {
    const supabase = await createClient()

    const yesterday = new Date()
    yesterday.setDate(yesterday.getDate() - 1)
    const dateStr = getLocalDateString(yesterday)

    try {
      // V2: Use leaderboard_snapshot table
      const { data } = await supabase
        .from('leaderboard_snapshot')
        .select('rank_xp, rank_streak, rank_level')
        .eq('user_id', userId)
        .eq('snapshot_date', dateStr)
        .single()

      return {
        global: data?.rank_xp || null,
        streak: data?.rank_streak || null,
        level: data?.rank_level || null,
      }
    } catch {
      return { global: null, streak: null, level: null }
    }
  },

  // ==================== SOCIAL/FRIENDS LEADERBOARD ====================

  /**
   * V2: Uses friendship, reward_balance, user_profile, habit_completion tables
   */
  async getFriendsLeaderboardExtended(userId: string): Promise<{
    leaderboard: Array<LeaderboardEntry & { 
      xp_this_week: number
      last_active: string | null
      is_active_today: boolean
    }>
    weeklyWinner: LeaderboardEntry | null
    streakChampion: LeaderboardEntry | null
  }> {
    const supabase = await createClient()

    // Get friend IDs - need to check BOTH directions since friendship is directional
    const [friendsAsUser, friendsAsFriend] = await Promise.all([
      supabase
        .from('friendship')
        .select('friend_id')
        .eq('user_id', userId)
        .eq('status', 'accepted'),
      supabase
        .from('friendship')
        .select('user_id')
        .eq('friend_id', userId)
        .eq('status', 'accepted')
    ])

    const friendIds = new Set<string>()
    friendsAsUser.data?.forEach(f => friendIds.add(f.friend_id))
    friendsAsFriend.data?.forEach(f => friendIds.add(f.user_id))
    friendIds.add(userId) // Include self

    const friendIdsArray = Array.from(friendIds)

    // Get rewards for friends with extended data (including username)
    const { data, error } = await supabase
      .from('reward_balance')
      .select(`
        user_id,
        total_xp,
        level,
        updated_at,
        profile:user_profile!reward_balance_user_id_fkey(username, display_name, avatar_url)
      `)
      .in('user_id', friendIdsArray)
      .order('total_xp', { ascending: false })

    if (error) throw error

    // V2: Get streak data and subscription data
    const [streakResult, subscriptionResult] = await Promise.all([
      supabase
        .from('habit_streak')
        .select('user_id, current_streak')
        .in('user_id', friendIdsArray),
      supabase
        .from('user_subscription')
        .select('user_id, plan_key')
        .in('user_id', friendIdsArray)
        .eq('status', 'active'),
    ])

    const streakMap = new Map<string, number>()
    streakResult.data?.forEach(s => {
      const current = streakMap.get(s.user_id) || 0
      streakMap.set(s.user_id, Math.max(current, s.current_streak))
    })

    const planMap = new Map<string, string>()
    subscriptionResult.data?.forEach(s => {
      planMap.set(s.user_id, s.plan_key)
    })

    // Get weekly XP for each friend
    const weekStart = new Date()
    weekStart.setDate(weekStart.getDate() - 7)
    const weekStartStr = getLocalDateString(weekStart)
    const today = getLocalDateString()

    // PERFORMANCE FIX: Batch fetch weekly XP and today's activity instead of N+1 queries
    // Get all weekly completions in one query
    const { data: weeklyCompletions } = await supabase
      .from('habit_completion')
      .select('user_id, xp_earned, completion_date')
      .in('user_id', friendIdsArray)
      .gte('completion_date', weekStartStr)

    // Build maps for weekly XP and today's activity
    const weeklyXpMap = new Map<string, number>()
    const todayActivityMap = new Map<string, boolean>()
    
    weeklyCompletions?.forEach(log => {
      // Sum weekly XP
      const currentXp = weeklyXpMap.get(log.user_id) || 0
      weeklyXpMap.set(log.user_id, currentXp + (log.xp_earned || 0))
      
      // Track today's activity
      if (log.completion_date === today) {
        todayActivityMap.set(log.user_id, true)
      }
    })

    // Build leaderboard without N+1 queries
    const leaderboard = (data || []).map((entry, index) => {
      return {
        user_id: entry.user_id,
        username: (entry.profile as any)?.username || null,
        display_name: (entry.profile as any)?.display_name || null,
        avatar_url: (entry.profile as any)?.avatar_url || null,
        total_xp: entry.total_xp,
        level: entry.level,
        current_streak: streakMap.get(entry.user_id) || 0,
        rank: index + 1,
        plan: (planMap.get(entry.user_id) || 'free') as 'free' | 'pro' | 'premium',
        xp_this_week: weeklyXpMap.get(entry.user_id) || 0,
        last_active: entry.updated_at,
        is_active_today: todayActivityMap.get(entry.user_id) || false,
      }
    })

    // Find weekly winner (most XP this week)
    const weeklyWinner = [...leaderboard].sort((a, b) => b.xp_this_week - a.xp_this_week)[0] || null

    // Find streak champion (longest current streak)
    const streakChampion = [...leaderboard].sort((a, b) => b.current_streak - a.current_streak)[0] || null

    return {
      leaderboard,
      weeklyWinner: weeklyWinner ? {
        user_id: weeklyWinner.user_id,
        username: weeklyWinner.username,
        display_name: weeklyWinner.display_name,
        avatar_url: weeklyWinner.avatar_url,
        total_xp: weeklyWinner.total_xp,
        level: weeklyWinner.level,
        current_streak: weeklyWinner.current_streak,
        rank: weeklyWinner.rank,
      } : null,
      streakChampion: streakChampion ? {
        user_id: streakChampion.user_id,
        username: streakChampion.username,
        display_name: streakChampion.display_name,
        avatar_url: streakChampion.avatar_url,
        total_xp: streakChampion.total_xp,
        level: streakChampion.level,
        current_streak: streakChampion.current_streak,
        rank: streakChampion.rank,
      } : null,
    }
  },

  /**
   * V2: Uses reward_balance, user_profile, habit_streak, habit_completion tables
   */
  async compareFriends(userId: string, friendId: string): Promise<{
    user: {
      id: string
      display_name: string | null
      avatar_url: string | null
      total_xp: number
      level: number
      current_streak: number
      longest_streak: number
      total_completions: number
      perfect_days: number
    }
    friend: {
      id: string
      display_name: string | null
      avatar_url: string | null
      total_xp: number
      level: number
      current_streak: number
      longest_streak: number
      total_completions: number
      perfect_days: number
    }
    comparison: {
      xp_diff: number
      level_diff: number
      streak_diff: number
      winner: 'user' | 'friend' | 'tie'
    }
  }> {
    const supabase = await createClient()

    // Get both users' reward data
    const { data: rewardsData, error: rewardsError } = await supabase
      .from('reward_balance')
      .select('user_id, total_xp, level')
      .in('user_id', [userId, friendId])

    if (rewardsError) throw rewardsError

    // Get profiles separately
    const { data: profilesData } = await supabase
      .from('user_profile')
      .select('user_id, display_name, avatar_url')
      .in('user_id', [userId, friendId])

    const profileMap = new Map((profilesData || []).map(p => [p.user_id, p]))

    const userData = rewardsData?.find((u) => u.user_id === userId)
    const friendData = rewardsData?.find((u) => u.user_id === friendId)

    // Handle missing data gracefully
    const defaultRewards = { total_xp: 0, level: 1 }
    const userRewards = userData || defaultRewards
    const friendRewards = friendData || defaultRewards

    // V2: Get streak data from habit_streak
    const { data: streaks } = await supabase
      .from('habit_streak')
      .select('user_id, current_streak, longest_streak')
      .in('user_id', [userId, friendId])

    const getStreakData = (uid: string) => {
      const userStreaks = streaks?.filter(s => s.user_id === uid) || []
      return {
        current: userStreaks.length > 0 ? Math.max(...userStreaks.map(s => s.current_streak || 0)) : 0,
        longest: userStreaks.length > 0 ? Math.max(...userStreaks.map(s => s.longest_streak || 0)) : 0,
      }
    }

    const userStreakData = getStreakData(userId)
    const friendStreakData = getStreakData(friendId)

    // Get total completions for both
    const { count: userCompletions } = await supabase
      .from('habit_completion')
      .select('*', { count: 'exact', head: true })
      .eq('user_id', userId)

    const { count: friendCompletions } = await supabase
      .from('habit_completion')
      .select('*', { count: 'exact', head: true })
      .eq('user_id', friendId)

    const userProfile = profileMap.get(userId)
    const friendProfile = profileMap.get(friendId)

    const user = {
      id: userId,
      display_name: userProfile?.display_name || null,
      avatar_url: userProfile?.avatar_url || null,
      total_xp: userRewards.total_xp,
      level: userRewards.level,
      current_streak: userStreakData.current,
      longest_streak: userStreakData.longest,
      total_completions: userCompletions || 0,
      perfect_days: 0,
    }

    const friend = {
      id: friendId,
      display_name: friendProfile?.display_name || null,
      avatar_url: friendProfile?.avatar_url || null,
      total_xp: friendRewards.total_xp,
      level: friendRewards.level,
      current_streak: friendStreakData.current,
      longest_streak: friendStreakData.longest,
      total_completions: friendCompletions || 0,
      perfect_days: 0,
    }

    // Determine winner based on XP
    let winner: 'user' | 'friend' | 'tie' = 'tie'
    if (user.total_xp > friend.total_xp) winner = 'user'
    else if (friend.total_xp > user.total_xp) winner = 'friend'

    return {
      user,
      friend,
      comparison: {
        xp_diff: user.total_xp - friend.total_xp,
        level_diff: user.level - friend.level,
        streak_diff: user.current_streak - friend.current_streak,
        winner,
      },
    }
  },

  // ==================== CALENDAR ====================

  /**
   * V2: Uses habit and habit_completion tables
   */
  async getCalendarData(userId: string, year: number, month: number): Promise<Record<string, { completed: number; total: number }>> {
    const supabase = await createClient()

    const startDate = getLocalDateString(new Date(year, month, 1))
    const endDate = getLocalDateString(new Date(year, month + 1, 0))

    // V2: Get habit completions for the month
    const { data: logs } = await supabase
      .from('habit_completion')
      .select('completion_date')
      .eq('user_id', userId)
      .gte('completion_date', startDate)
      .lte('completion_date', endDate)

    // Get total habits count
    const { count: totalHabits } = await supabase
      .from('habit')
      .select('*', { count: 'exact', head: true })
      .eq('user_id', userId)
      .eq('is_active', true)
      .eq('is_deleted', false)

    // Group by date
    const result: Record<string, { completed: number; total: number }> = {}
    
    logs?.forEach((log) => {
      const date = log.completion_date
      if (!result[date]) {
        result[date] = { completed: 0, total: totalHabits || 0 }
      }
      result[date].completed++
    })

    return result
  },

  // ==================== FEEDBACK ====================

  async submitFeedback(
    userId: string,
    type: 'bug' | 'feature' | 'improvement' | 'other',
    title: string,
    description: string,
    email?: string
  ): Promise<{ success: boolean; id?: string }> {
    const supabase = await createClient()

    const { data, error } = await supabase
      .from('feedback')
      .insert({
        user_id: userId,
        type,
        title,
        description,
        email,
        status: 'pending',
      })
      .select('id')
      .single()

    if (error) throw error
    return { success: true, id: data?.id }
  },
}
