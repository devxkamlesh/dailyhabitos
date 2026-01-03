import { NextRequest, NextResponse } from 'next/server'
import { createClient, createServiceClient } from '@/lib/supabase/server'

export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
  try {
    const supabase = await createClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    
    if (authError || !user) {
      console.error('Auth error:', authError)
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

    // Sanitize query - remove special characters that could break the query
    const sanitizedQuery = query.replace(/[%_'"\\]/g, '').trim()
    
    if (sanitizedQuery.length < 2) {
      return NextResponse.json({ success: true, users: [] })
    }

    // Search users - try email first (most reliable)
    let users: any[] = []
    
    // Try searching by email
    const { data: emailUsers, error: emailError } = await serviceClient
      .from('user')
      .select('id, email, full_name, username, avatar_url')
      .ilike('email', `%${sanitizedQuery}%`)
      .limit(limit)

    if (emailError) {
      console.error('Email search error:', emailError)
    } else {
      users = emailUsers || []
    }

    // If no results from email, try full_name
    if (users.length === 0) {
      const { data: nameUsers, error: nameError } = await serviceClient
        .from('user')
        .select('id, email, full_name, username, avatar_url')
        .ilike('full_name', `%${sanitizedQuery}%`)
        .limit(limit)

      if (nameError) {
        console.error('Name search error:', nameError)
      } else {
        users = nameUsers || []
      }
    }

    // If still no results, try username
    if (users.length === 0) {
      const { data: usernameUsers, error: usernameError } = await serviceClient
        .from('user')
        .select('id, email, full_name, username, avatar_url')
        .ilike('username', `%${sanitizedQuery}%`)
        .limit(limit)

      if (usernameError) {
        console.error('Username search error:', usernameError)
      } else {
        users = usernameUsers || []
      }
    }

    if (users.length === 0) {
      return NextResponse.json({ success: true, users: [] })
    }

    // Check which users have push notifications enabled
    const userIds = users.map(u => u.id)
    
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
      // Continue without push info
    }

    const enrichedUsers = users.map(u => ({
      ...u,
      has_push: usersWithPush.has(u.id)
    }))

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
