/**
 * POST /api/admin/sessions/revoke-all - Revoke all sessions for a user (super admin only)
 */

export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createClient as createAdminClient } from '@supabase/supabase-js'

export async function POST(request: NextRequest) {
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

    const body = await request.json()
    const { userId } = body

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

    // Get all user sessions
    const { data: sessions, error: listError } = await adminClient.auth.admin.listUserSessions(userId)

    if (listError) {
      console.error('Error listing sessions:', listError)
      return NextResponse.json(
        { success: false, error: 'Failed to list sessions' },
        { status: 500 }
      )
    }

    // Revoke all sessions
    let revokedCount = 0
    for (const session of sessions || []) {
      const { error } = await adminClient.auth.admin.deleteSession(session.id)
      if (!error) {
        revokedCount++
      }
    }

    // Log admin action
    await supabase.from('audit_log').insert({
      actor_id: user.id,
      actor_type: 'admin',
      action: 'all_sessions_revoked',
      target_type: 'user',
      target_id: userId,
      metadata: {
        sessions_count: revokedCount,
        revoked_by: 'super_admin'
      }
    })

    return NextResponse.json({
      success: true,
      message: `All ${revokedCount} sessions revoked successfully`
    })
  } catch (error) {
    console.error('Admin session revoke-all error:', error)
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    )
  }
}
