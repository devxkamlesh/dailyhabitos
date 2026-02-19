/**
 * GET /api/admin/sessions - Get sessions for any user (super admin only)
 */

export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createClient as createAdminClient } from '@supabase/supabase-js'

export async function GET(request: NextRequest) {
  try {
    const supabase = await createClient()
    
    // Check if user is admin
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    if (authError || !user) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: 401 }
      )
    }

    // Check admin role
    const { data: adminRole } = await supabase
      .from('user_admin_role')
      .select('role_key')
      .eq('user_id', user.id)
      .single()

    if (!adminRole || adminRole.role_key !== 'super_admin') {
      return NextResponse.json(
        { success: false, error: 'Forbidden - Super admin access required' },
        { status: 403 }
      )
    }

    const { searchParams } = new URL(request.url)
    const userId = searchParams.get('userId')

    if (!userId) {
      return NextResponse.json(
        { success: false, error: 'User ID is required' },
        { status: 400 }
      )
    }

    // Create admin client with service role key
    const adminClient = createAdminClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!,
      {
        auth: {
          autoRefreshToken: false,
          persistSession: false
        }
      }
    )

    // Use Admin API to list user sessions
    const { data, error } = await adminClient.auth.admin.listUserSessions(userId)

    if (error) {
      console.error('Error fetching sessions:', error)
      return NextResponse.json(
        { success: false, error: 'Failed to fetch sessions' },
        { status: 500 }
      )
    }

    // Format sessions
    const sessions = (data || []).map(session => ({
      id: session.id,
      user_id: userId,
      created_at: session.created_at,
      updated_at: session.refreshed_at || session.created_at,
      ip_address: session.ip,
      user_agent: session.user_agent,
      is_current: false
    }))

    return NextResponse.json({
      success: true,
      data: { sessions }
    })
  } catch (error) {
    console.error('Admin session fetch error:', error)
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    )
  }
}
