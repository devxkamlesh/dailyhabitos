/**
 * POST /api/admin/sessions/revoke - Revoke any user's session (super admin only)
 */

export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/db/server'
import { revokeAllSessions } from '@/lib/auth/service'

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
    const { sessionId, userId } = body

    if (!userId) {
      return NextResponse.json(
        { success: false, error: 'User ID is required' },
        { status: 400 }
      )
    }

    // Sign out the user (this will invalidate all their sessions).
    //
    // Behaviour is unchanged from the GoTrue `auth.admin.signOut(userId)` this
    // replaces: that call also killed every session, not just `sessionId`, which is
    // why the body's sessionId has never been used.
    try {
      await revokeAllSessions(userId)
    } catch (error) {
      console.error('Error revoking session:', error)
      return NextResponse.json(
        { success: false, error: 'Failed to revoke session' },
        { status: 500 }
      )
    }

    // Log admin action
    await supabase.from('audit_log').insert({
      actor_id: user.id,
      actor_type: 'admin',
      action: 'session_revoked',
      target_type: 'user',
      target_id: userId,
      metadata: {
        revoked_by: 'super_admin'
      }
    })

    return NextResponse.json({
      success: true,
      message: 'User signed out successfully'
    })
  } catch (error) {
    console.error('Admin session revoke error:', error)
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    )
  }
}
