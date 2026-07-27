/**
 * GET /api/admin/sessions - Get sessions for any user (super admin only)
 */

export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/db/server'
import { getUserById, listSessions } from '@/lib/auth/service'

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

    // Get user to verify they exist
    const targetUser = await getUserById(userId)

    if (!targetUser) {
      return NextResponse.json(
        { success: false, error: 'User not found' },
        { status: 404 }
      )
    }

    // Sessions are rows in auth.session now, so they can actually be listed. The
    // Supabase GoTrue admin API had no equivalent, which is why this used to return
    // an empty array. No current cookie is passed: the admin is looking at someone
    // else's sessions, so none of them are "current".
    const sessions = await listSessions(userId, undefined)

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
