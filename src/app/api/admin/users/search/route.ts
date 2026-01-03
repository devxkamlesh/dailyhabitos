import { NextRequest, NextResponse } from 'next/server'
import { createClient, createServiceClient } from '@/lib/supabase/server'

export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
  try {
    const supabase = await createClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    
    if (authError || !user) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })
    }

    const serviceClient = createServiceClient()

    // Check admin permissions
    const { data: role, error: roleError } = await serviceClient
      .from('user_admin_role')
      .select('role_key')
      .eq('user_id', user.id)
      .single()

    if (roleError) {
      console.error('Role check error:', roleError)
    }

    if (!role || !['super_admin', 'admin', 'moderator'].includes(role.role_key)) {
      return NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 })
    }

    const { searchParams } = new URL(request.url)
    const query = searchParams.get('q') || ''
    const limit = parseInt(searchParams.get('limit') || '10')

    if (query.length < 2) {
      return NextResponse.json({ success: true, users: [] })
    }

    // Sanitize query
    const sanitizedQuery = query.replace(/[%_'"\\]/g, '').trim()
    
    if (sanitizedQuery.length < 2) {
      return NextResponse.json({ success: true, users: [] })
    }

    // Search in user table by email first
    const { data: emailUsers, error: emailError } = await serviceClient
      .from('user')
      .select('id, email')
      .ilike('email', `%${sanitizedQuery}%`)
      .limit(limit)

    if (emailError) {
      console.error('Email search error:', emailError)
      return NextResponse.json({ success: false, error: 'Search failed' }, { status: 500 })
    }

    // Get user IDs from email search
    let userIds = emailUsers?.map(u => u.id) || []

    // Also search in user_profile by display_name and username
    const { data: profileUsers, error: profileError } = await serviceClient
      .from('user_profile')
      .select('user_id, username, display_name, avatar_url')
      .or(`display_name.ilike.%${sanitizedQuery}%,username.ilike.%${sanitizedQuery}%`)
      .limit(limit)

    if (profileError) {
      console.error('Profile search error:', profileError)
    } else if (profileUsers) {
      // Add profile user IDs to the list (avoid duplicates)
      const profileUserIds = profileUsers.map(p => p.user_id)
      userIds = [...new Set([...userIds, ...profileUserIds])]
    }

    if (userIds.length === 0) {
      return NextResponse.json({ success: true, users: [] })
    }

    // Get full user data with profiles
    const { data: users, error: usersError } = await serviceClient
      .from('user')
      .select('id, email')
      .in('id', userIds)
      .limit(limit)

    if (usersError) {
      console.error('Users fetch error:', usersError)
      return NextResponse.json({ success: false, error: 'Search failed' }, { status: 500 })
    }

    // Get profiles for these users
    const { data: profiles } = await serviceClient
      .from('user_profile')
      .select('user_id, username, display_name, avatar_url')
      .in('user_id', userIds)

    const profileMap = new Map(profiles?.map(p => [p.user_id, p]) || [])

    // Check push subscriptions
    let usersWithPush = new Set<string>()
    try {
      const { data: pushSubs } = await serviceClient
        .from('push_subscription')
        .select('user_id')
        .in('user_id', userIds)
        .eq('is_active', true)

      usersWithPush = new Set(pushSubs?.map(s => s.user_id) || [])
    } catch (pushError) {
      console.error('Push subscription check error:', pushError)
    }

    // Combine user and profile data
    const enrichedUsers = users?.map(u => {
      const profile = profileMap.get(u.id)
      return {
        id: u.id,
        email: u.email,
        full_name: profile?.display_name || null,
        username: profile?.username || null,
        avatar_url: profile?.avatar_url || null,
        has_push: usersWithPush.has(u.id)
      }
    }) || []

    return NextResponse.json({
      success: true,
      users: enrichedUsers
    })

  } catch (error) {
    console.error('User search error:', error)
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    )
  }
}
