import { NextRequest, NextResponse } from 'next/server'
import { createClient, createServiceClient } from '@/lib/supabase/server'

export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    
    if (!user) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })
    }

    const serviceClient = createServiceClient()

    // Check admin permissions
    const { data: role } = await serviceClient
      .from('user_admin_role')
      .select('role_key')
      .eq('user_id', user.id)
      .single()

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

    // Search users by email, name, or username using ilike
    const { data: users, error } = await serviceClient
      .from('user')
      .select('id, email, full_name, username, avatar_url')
      .or(`email.ilike.%${sanitizedQuery}%,full_name.ilike.%${sanitizedQuery}%,username.ilike.%${sanitizedQuery}%`)
      .limit(limit)

    if (error) {
      console.error('Search error:', error)
      // Try a simpler search if the or query fails
      const { data: fallbackUsers, error: fallbackError } = await serviceClient
        .from('user')
        .select('id, email, full_name, username, avatar_url')
        .ilike('email', `%${sanitizedQuery}%`)
        .limit(limit)
      
      if (fallbackError) {
        console.error('Fallback search error:', fallbackError)
        return NextResponse.json({ success: false, error: 'Search failed' }, { status: 500 })
      }
      
      return NextResponse.json({ success: true, users: fallbackUsers || [] })
    }

    // Check which users have push notifications enabled
    const userIds = users?.map(u => u.id) || []
    
    if (userIds.length === 0) {
      return NextResponse.json({ success: true, users: [] })
    }

    const { data: pushSubs } = await serviceClient
      .from('push_subscription')
      .select('user_id')
      .in('user_id', userIds)
      .eq('is_active', true)

    const usersWithPush = new Set(pushSubs?.map(s => s.user_id) || [])

    const enrichedUsers = users?.map(u => ({
      ...u,
      has_push: usersWithPush.has(u.id)
    })) || []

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
