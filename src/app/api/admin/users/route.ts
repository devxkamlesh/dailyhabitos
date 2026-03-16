import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { createClient as createServerClient } from '@/lib/supabase/server'

export const dynamic = 'force-dynamic'

function getServiceClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } }
  )
}

export async function GET(request: NextRequest) {
  try {
    // Auth check
    const authClient = await createServerClient()
    const { data: { user } } = await authClient.auth.getUser()
    if (!user) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })
    }

    const supabase = getServiceClient()
    
    // Admin role check
    const { data: role } = await supabase
      .from('user_admin_role')
      .select('role_key')
      .eq('user_id', user.id)
      .or('expires_at.is.null,expires_at.gt.now()')
      .single()
    
    if (!role || !['super_admin', 'admin'].includes(role.role_key)) {
      return NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 })
    }
    const { searchParams } = new URL(request.url)
    
    const page = parseInt(searchParams.get('page') || '1')
    const pageSize = parseInt(searchParams.get('pageSize') || '20')
    const search = searchParams.get('search') || ''
    const plan = searchParams.get('plan') || ''
    const status = searchParams.get('status') || ''
    
    const offset = (page - 1) * pageSize

    // Build query for users with profiles
    let query = supabase
      .from('user')
      .select(`
        id,
        email,
        is_banned,
        created_at,
        user_profile (
          username,
          display_name,
          avatar_url
        )
      `, { count: 'exact' })
      .order('created_at', { ascending: false })
      .range(offset, offset + pageSize - 1)

    // Apply search filter - search in email, username, and display_name
    if (search) {
      // For searching across user and user_profile tables, we need to use a different approach
      // First, get matching profile IDs
      const { data: matchingProfiles } = await supabase
        .from('user_profile')
        .select('user_id')
        .or(`username.ilike.%${search}%,display_name.ilike.%${search}%`)
      
      const matchingUserIds = matchingProfiles?.map(p => p.user_id) || []
      
      // Then filter users by email OR matching profile user_ids
      if (matchingUserIds.length > 0) {
        query = query.or(`email.ilike.%${search}%,id.in.(${matchingUserIds.join(',')})`)
      } else {
        query = query.ilike('email', `%${search}%`)
      }
    }

    // Apply status filter
    if (status === 'banned') {
      query = query.eq('is_banned', true)
    } else if (status === 'active') {
      query = query.eq('is_banned', false)
    }

    const { data: users, count, error } = await query

    if (error) {
      console.error('Error fetching users:', error)
      return NextResponse.json(
        { success: false, error: error.message },
        { status: 500 }
      )
    }

    // If no users found, return empty array
    if (!users || users.length === 0) {
      return NextResponse.json({
        success: true,
        data: {
          data: [],
          total: 0,
          page,
          pageSize,
          totalPages: 0,
        },
      })
    }

    // Get subscription data for plan filtering
    const userIds = users?.map(u => u.id) || []
    
    let subscriptions: Record<string, string> = {}
    if (userIds.length > 0) {
      const { data: subs } = await supabase
        .from('user_subscription')
        .select('user_id, plan_key')
        .in('user_id', userIds)
        .eq('status', 'active')
      
      subscriptions = (subs || []).reduce((acc, s) => {
        acc[s.user_id] = s.plan_key
        return acc
      }, {} as Record<string, string>)
    }

    // Get habit counts (exclude deleted habits)
    let habitCounts: Record<string, number> = {}
    if (userIds.length > 0) {
      const { data: habits } = await supabase
        .from('habit')
        .select('user_id')
        .in('user_id', userIds)
        .is('deleted_at', null)
      
      habitCounts = (habits || []).reduce((acc, h) => {
        acc[h.user_id] = (acc[h.user_id] || 0) + 1
        return acc
      }, {} as Record<string, number>)
    }


    // Transform data
    let transformedUsers = (users || []).map(user => {
      const profile = Array.isArray(user.user_profile) ? user.user_profile[0] : user.user_profile
      const userPlan = subscriptions[user.id] || 'free'
      
      return {
        id: user.id,
        email: user.email,
        display_name: profile?.display_name || null,
        username: profile?.username || null,
        avatar_url: profile?.avatar_url || null,
        plan: userPlan,
        is_banned: user.is_banned || false,
        ban_type: (user as Record<string, unknown>).ban_type || null,
        ban_reason: (user as Record<string, unknown>).ban_reason || null,
        banned_at: (user as Record<string, unknown>).banned_at || null,
        banned_until: (user as Record<string, unknown>).banned_until || null,
        created_at: user.created_at,
        habits_count: habitCounts[user.id] || 0,
      }
    })

    // Apply plan filter (client-side since it's from a different table)
    if (plan) {
      transformedUsers = transformedUsers.filter(u => u.plan === plan)
    }

    const total = count || 0
    const totalPages = Math.ceil(total / pageSize)

    return NextResponse.json({
      success: true,
      data: {
        data: transformedUsers,
        total,
        page,
        pageSize,
        totalPages,
      },
    })
  } catch (error) {
    console.error('Admin users error:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to fetch users' },
      { status: 500 }
    )
  }
}
