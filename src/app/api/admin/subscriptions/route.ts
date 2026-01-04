import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createClient as createSupabaseClient } from '@supabase/supabase-js'
import { env } from '@/lib/config/env'

function getServiceClient() {
  return createSupabaseClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_KEY || env.SUPABASE_ANON_KEY, {
    auth: { autoRefreshToken: false, persistSession: false },
  })
}

export async function GET(request: NextRequest) {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })

    const serviceClient = getServiceClient()
    
    // Check if requester is admin
    const { data: requesterRole } = await serviceClient
      .from('user_admin_role')
      .select('role_key')
      .eq('user_id', user.id)
      .single()
    
    if (!requesterRole || !['super_admin', 'admin'].includes(requesterRole.role_key)) {
      return NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 })
    }

    // Parse query params
    const { searchParams } = new URL(request.url)
    const page = parseInt(searchParams.get('page') || '1')
    const limit = 20
    const offset = (page - 1) * limit
    const search = searchParams.get('search') || ''
    const planFilter = searchParams.get('plan') || ''
    const statusFilter = searchParams.get('status') || ''

    // Build query for subscriptions
    let query = serviceClient
      .from('user_subscription')
      .select('id, user_id, plan_key, status, started_at, expires_at, cancelled_at')
      .order('started_at', { ascending: false })
      .range(offset, offset + limit - 1)

    if (planFilter) {
      query = query.eq('plan_key', planFilter)
    }
    if (statusFilter) {
      query = query.eq('status', statusFilter)
    }

    const { data: subscriptions, error } = await query

    if (error) throw error

    // Get user emails for subscriptions
    const userIds = subscriptions?.map((s: { user_id: string }) => s.user_id) || []
    const { data: users } = await serviceClient
      .from('user')
      .select('id, email')
      .in('id', userIds)

    const userMap = new Map((users || []).map((u: { id: string; email: string }) => [u.id, u.email]))

    // Filter by search (email) and enrich with email
    let enrichedSubs = subscriptions?.map((sub: { user_id: string; id: string; plan_key: string; status: string; started_at: string; expires_at: string | null; cancelled_at: string | null }) => ({
      ...sub,
      user_email: userMap.get(sub.user_id) || 'Unknown',
    })) || []

    if (search) {
      enrichedSubs = enrichedSubs.filter((s: { user_email: string }) => 
        s.user_email.toLowerCase().includes(search.toLowerCase())
      )
    }

    // Get stats
    const { data: allSubs } = await serviceClient
      .from('user_subscription')
      .select('plan_key, status')

    const stats = {
      total: allSubs?.length || 0,
      active: allSubs?.filter((s: { status: string }) => s.status === 'active').length || 0,
      pro: allSubs?.filter((s: { plan_key: string }) => s.plan_key === 'pro').length || 0,
      premium: allSubs?.filter((s: { plan_key: string }) => s.plan_key === 'premium').length || 0,
    }

    return NextResponse.json({ 
      success: true, 
      data: enrichedSubs,
      stats,
      pagination: { page, limit, hasMore: subscriptions?.length === limit }
    })
  } catch (error) {
    console.error('Error fetching subscriptions:', error)
    return NextResponse.json({ success: false, error: 'Failed to fetch subscriptions' }, { status: 500 })
  }
}
