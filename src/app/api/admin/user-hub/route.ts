/**
 * Advanced User Hub API
 * GET /api/admin/user-hub - Get users with advanced filtering
 * POST /api/admin/user-hub/bulk - Bulk actions on users
 */

import { NextRequest, NextResponse } from 'next/server'
import { validateAdminAuth } from '@/lib/middleware/admin-auth'
import { createClient } from '@supabase/supabase-js'

export const dynamic = 'force-dynamic'

function getServiceClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } }
  )
}

export async function GET(request: NextRequest) {
  const authResult = await validateAdminAuth(request)
  if (!authResult.success) {
    return NextResponse.json({ success: false, error: authResult.error }, { status: authResult.status || 401 })
  }

  try {
    const { searchParams } = new URL(request.url)
    const supabase = getServiceClient()

    // Pagination
    const page = parseInt(searchParams.get('page') || '1')
    const pageSize = parseInt(searchParams.get('pageSize') || '25')
    const offset = (page - 1) * pageSize

    // Filters
    const search = searchParams.get('search') || ''
    const plans = searchParams.get('plans')?.split(',').filter(Boolean) || []
    const tags = searchParams.get('tags')?.split(',').filter(Boolean) || []
    const status = searchParams.get('status') || '' // active, banned, all
    const activity = searchParams.get('activity') || '' // active_7d, active_30d, dormant, churned
    const streakStatus = searchParams.get('streakStatus') || '' // on_fire, building, lost, never
    const levelMin = parseInt(searchParams.get('levelMin') || '0')
    const levelMax = parseInt(searchParams.get('levelMax') || '100')
    const joinedAfter = searchParams.get('joinedAfter') || ''
    const joinedBefore = searchParams.get('joinedBefore') || ''
    const sortBy = searchParams.get('sortBy') || 'created_at'
    const sortOrder = searchParams.get('sortOrder') || 'desc'

    // Build base query
    let query = supabase
      .from('user')
      .select(`
        id,
        email,
        is_banned,
        created_at,
        last_sign_in_at,
        user_profile!inner (
          username,
          display_name,
          avatar_url,
          avatar_config
        )
      `, { count: 'exact' })

    // Apply search
    if (search) {
      query = query.or(`email.ilike.%${search}%,user_profile.username.ilike.%${search}%,user_profile.display_name.ilike.%${search}%`)
    }

    // Apply status filter
    if (status === 'banned') {
      query = query.eq('is_banned', true)
    } else if (status === 'active') {
      query = query.eq('is_banned', false)
    }

    // Apply date filters
    if (joinedAfter) {
      query = query.gte('created_at', joinedAfter)
    }
    if (joinedBefore) {
      query = query.lte('created_at', joinedBefore)
    }

    // Apply sorting and pagination
    query = query
      .order(sortBy, { ascending: sortOrder === 'asc' })
      .range(offset, offset + pageSize - 1)

    const { data: users, count, error } = await query

    if (error) throw error

    if (!users || users.length === 0) {
      return NextResponse.json({
        success: true,
        data: { users: [], total: 0, page, pageSize, totalPages: 0, stats: getEmptyStats() }
      })
    }

    const userIds = users.map(u => u.id)

    // Fetch additional data in parallel
    const [subscriptions, rewards, streaks, customTags, lastActivity] = await Promise.all([
      // Subscriptions
      supabase
        .from('user_subscription')
        .select('user_id, plan_key, status, expires_at')
        .in('user_id', userIds)
        .eq('status', 'active'),
      
      // Rewards (XP, coins, level)
      supabase
        .from('reward_balance')
        .select('user_id, total_xp, xp, coins')
        .in('user_id', userIds),
      
      // Streaks
      supabase
        .from('habit_streak')
        .select('user_id, current_streak, longest_streak')
        .in('user_id', userIds),
      
      // Custom tags
      supabase
        .from('user_custom_tag')
        .select(`
          user_id,
          tag:tag_id (id, name, icon, color, bg_color)
        `)
        .in('user_id', userIds),
      
      // Last activity (habit completion)
      supabase
        .from('habit_completion')
        .select('user_id, completed_at')
        .in('user_id', userIds)
        .order('completed_at', { ascending: false })
    ])

    // Build lookup maps
    const subMap = new Map((subscriptions.data || []).map(s => [s.user_id, s]))
    const rewardMap = new Map((rewards.data || []).map(r => [r.user_id, r]))
    
    // Aggregate streaks per user (max values)
    const streakMap = new Map<string, { current: number; longest: number }>()
    for (const s of (streaks.data || [])) {
      const existing = streakMap.get(s.user_id)
      if (!existing) {
        streakMap.set(s.user_id, { current: s.current_streak || 0, longest: s.longest_streak || 0 })
      } else {
        streakMap.set(s.user_id, {
          current: Math.max(existing.current, s.current_streak || 0),
          longest: Math.max(existing.longest, s.longest_streak || 0)
        })
      }
    }

    // Aggregate tags per user
    const tagMap = new Map<string, any[]>()
    for (const t of (customTags.data || [])) {
      if (!t.tag) continue
      const existing = tagMap.get(t.user_id) || []
      existing.push(t.tag)
      tagMap.set(t.user_id, existing)
    }

    // Get last activity per user
    const activityMap = new Map<string, string>()
    for (const a of (lastActivity.data || [])) {
      if (!activityMap.has(a.user_id)) {
        activityMap.set(a.user_id, a.completed_at)
      }
    }

    // Calculate level from XP
    const calculateLevel = (totalXp: number): number => {
      let level = 1
      let xpRemaining = totalXp
      while (level < 100) {
        const xpForLevel = Math.floor(500 * level * (1 + level * 0.1))
        if (xpRemaining < xpForLevel) break
        xpRemaining -= xpForLevel
        level++
      }
      return level
    }

    // Transform users
    let transformedUsers = users.map(user => {
      const profile = Array.isArray(user.user_profile) ? user.user_profile[0] : user.user_profile
      const sub = subMap.get(user.id)
      const reward = rewardMap.get(user.id)
      const streak = streakMap.get(user.id)
      const userTags = tagMap.get(user.id) || []
      const lastActive = activityMap.get(user.id)

      const totalXp = reward?.total_xp || reward?.xp || 0
      const level = calculateLevel(totalXp)

      // Calculate activity status
      let activityStatus = 'never'
      if (lastActive) {
        const daysSinceActive = Math.floor((Date.now() - new Date(lastActive).getTime()) / (1000 * 60 * 60 * 24))
        if (daysSinceActive <= 7) activityStatus = 'active_7d'
        else if (daysSinceActive <= 30) activityStatus = 'active_30d'
        else if (daysSinceActive <= 90) activityStatus = 'dormant'
        else activityStatus = 'churned'
      }

      // Calculate streak status
      let userStreakStatus = 'never'
      if (streak) {
        if (streak.current >= 7) userStreakStatus = 'on_fire'
        else if (streak.current >= 1) userStreakStatus = 'building'
        else if (streak.longest > 0) userStreakStatus = 'lost'
      }

      return {
        id: user.id,
        email: user.email,
        username: profile?.username || null,
        display_name: profile?.display_name || null,
        avatar_config: profile?.avatar_config || null,
        plan: sub?.plan_key || 'free',
        plan_expires: sub?.expires_at || null,
        is_banned: user.is_banned || false,
        created_at: user.created_at,
        last_sign_in: user.last_sign_in_at,
        last_active: lastActive || null,
        activity_status: activityStatus,
        level,
        total_xp: totalXp,
        coins: reward?.coins || 0,
        current_streak: streak?.current || 0,
        longest_streak: streak?.longest || 0,
        streak_status: userStreakStatus,
        tags: userTags,
      }
    })

    // Apply client-side filters
    if (plans.length > 0) {
      transformedUsers = transformedUsers.filter(u => plans.includes(u.plan))
    }
    if (tags.length > 0) {
      transformedUsers = transformedUsers.filter(u => 
        u.tags.some((t: any) => tags.includes(t.id))
      )
    }
    if (activity) {
      transformedUsers = transformedUsers.filter(u => u.activity_status === activity)
    }
    if (streakStatus) {
      transformedUsers = transformedUsers.filter(u => u.streak_status === streakStatus)
    }
    if (levelMin > 0 || levelMax < 100) {
      transformedUsers = transformedUsers.filter(u => u.level >= levelMin && u.level <= levelMax)
    }

    // Calculate stats
    const stats = {
      total: count || 0,
      byPlan: {
        free: transformedUsers.filter(u => u.plan === 'free').length,
        pro: transformedUsers.filter(u => u.plan === 'pro').length,
        premium: transformedUsers.filter(u => u.plan === 'premium').length,
      },
      byActivity: {
        active_7d: transformedUsers.filter(u => u.activity_status === 'active_7d').length,
        active_30d: transformedUsers.filter(u => u.activity_status === 'active_30d').length,
        dormant: transformedUsers.filter(u => u.activity_status === 'dormant').length,
        churned: transformedUsers.filter(u => u.activity_status === 'churned').length,
        never: transformedUsers.filter(u => u.activity_status === 'never').length,
      },
      byStreak: {
        on_fire: transformedUsers.filter(u => u.streak_status === 'on_fire').length,
        building: transformedUsers.filter(u => u.streak_status === 'building').length,
        lost: transformedUsers.filter(u => u.streak_status === 'lost').length,
        never: transformedUsers.filter(u => u.streak_status === 'never').length,
      },
      banned: transformedUsers.filter(u => u.is_banned).length,
    }

    return NextResponse.json({
      success: true,
      data: {
        users: transformedUsers,
        total: count || 0,
        filtered: transformedUsers.length,
        page,
        pageSize,
        totalPages: Math.ceil((count || 0) / pageSize),
        stats,
      }
    })
  } catch (error) {
    console.error('User hub error:', error)
    return NextResponse.json({ success: false, error: 'Failed to fetch users' }, { status: 500 })
  }
}

function getEmptyStats() {
  return {
    total: 0,
    byPlan: { free: 0, pro: 0, premium: 0 },
    byActivity: { active_7d: 0, active_30d: 0, dormant: 0, churned: 0, never: 0 },
    byStreak: { on_fire: 0, building: 0, lost: 0, never: 0 },
    banned: 0,
  }
}
