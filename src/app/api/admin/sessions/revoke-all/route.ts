/**
 * POST /api/admin/sessions/revoke-all - Revoke all sessions for a user (super admin only)
 */

export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/db/server'
import { getUserById, revokeAllSessions } from '@/lib/auth/service'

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

    // Get user to verify they exist
    const targetUser = await getUserById(userId)

    if (!targetUser) {
      return NextResponse.json(
        { success: false, error: 'User not found' },
        { status: 404 }
      )
    }

    // Delete every session row for the user. Replaces
    // `auth.admin.signOut(userId)`; there are no refresh tokens to invalidate any
    // more, the session rows themselves are the credential.
    try {
      await revokeAllSessions(userId)
    } catch (signOutError) {
      console.error('Error signing out user:', signOutError)
      return NextResponse.json(
        { success: false, error: 'Failed to revoke sessions' },
        { status: 500 }
      )
    }

    // Log admin action
    await supabase.from('audit_log').insert({
      actor_id: user.id,
      actor_type: 'admin',
      action: 'all_sessions_revoked',
      target_type: 'user',
      target_id: userId,
      metadata: {
        revoked_by: 'super_admin'
      }
    })

    return NextResponse.json({
      success: true,
      message: 'All sessions revoked successfully'
    })
  } catch (error) {
    console.error('Admin session revoke-all error:', error)
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    )
  }
}
