import { getServiceClient } from '@/lib/db/server'
import { NextRequest, NextResponse } from 'next/server'
import { revokeAllSessions } from '@/lib/auth/service'
import { validateAdminAuth, adminAuthError } from '@/lib/middleware/admin-auth'

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ userId: string }> }
) {
  try {
    // SECURITY: this endpoint had no authorization check at all, so anyone who could
    // reach it could ban any account by id. The check has to run before the service
    // client is built, because that client bypasses RLS.
    const authResult = await validateAdminAuth(request)
    if (!authResult.success || !authResult.context) {
      return adminAuthError(authResult)
    }

    const { userId } = await params
    const supabase = getServiceClient()
    const body = await request.json()
    
    const { 
      ban_type = 'permanent', // 'temp' or 'permanent'
      reason = '',
      duration_hours = null, // Only for temp bans
    } = body

    // The acting admin comes from the verified session, never from the request body.
    // A client-supplied admin_id would let the caller forge the audit trail.
    const admin_id = authResult.context.userId

    // Calculate banned_until for temp bans
    let banned_until = null
    if (ban_type === 'temp' && duration_hours) {
      banned_until = new Date(Date.now() + duration_hours * 60 * 60 * 1000).toISOString()
    }

    // First, check if ban columns exist by trying to update with all fields
    const updateData: Record<string, unknown> = {
      is_banned: true,
      updated_at: new Date().toISOString()
    }

    // Try to add optional ban fields (may not exist if migration not run)
    try {
      // Check if columns exist by querying the user first
      const { data: userData } = await supabase
        .from('user')
        .select('id, ban_type')
        .eq('id', userId)
        .single()
      
      // If ban_type column exists, add all ban fields
      if (userData && 'ban_type' in userData) {
        updateData.ban_type = ban_type
        updateData.ban_reason = reason
        updateData.banned_at = new Date().toISOString()
        updateData.banned_until = banned_until
        updateData.banned_by = admin_id
      }
    } catch {
      // Columns don't exist, just use is_banned
      console.log('Ban columns not found, using is_banned only')
    }

    // Update user ban status
    const { error: updateError, data: updateResult } = await supabase
      .from('user')
      .update(updateData)
      .eq('id', userId)
      .select()

    if (updateError) {
      console.error('Update error:', updateError)
      return NextResponse.json(
        { success: false, error: updateError.message },
        { status: 500 }
      )
    }

    if (!updateResult || updateResult.length === 0) {
      return NextResponse.json(
        { success: false, error: 'User not found' },
        { status: 404 }
      )
    }

    // Revoke every active session so the ban takes effect immediately rather than
    // whenever their current session happens to expire.
    //
    // Belt and braces: validateSession also refuses to authenticate a banned user,
    // so even a session that survived this delete stops working on the next
    // request. Deleting the rows is still worth doing, so the ban is visible in
    // the sessions table too.
    try {
      await revokeAllSessions(userId)
    } catch (sessionError) {
      console.error('Error revoking sessions:', sessionError)
      // Continue with the ban: the is_banned flag alone already blocks access.
    }

    // Also invalidate any push notification subscriptions
    try {
      await supabase
        .from('push_subscription')
        .update({ is_active: false })
        .eq('user_id', userId)
    } catch {
      // Table might not exist
    }

    // Try to log to ban history (may fail if table doesn't exist)
    try {
      await supabase
        .from('user_ban_history')
        .insert({
          user_id: userId,
          action: 'ban',
          ban_type,
          reason,
          duration_hours: ban_type === 'temp' ? duration_hours : null,
          banned_until,
          performed_by: admin_id
        })
    } catch (historyError) {
      console.log('Ban history table not found, skipping history log')
    }

    return NextResponse.json({ 
      success: true, 
      message: ban_type === 'temp' 
        ? `User temporarily banned for ${duration_hours} hours` 
        : 'User permanently banned',
      sessionsRevoked: true,
      user: updateResult[0]
    })
  } catch (error) {
    console.error('Ban user error:', error)
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : 'Failed to ban user' },
      { status: 500 }
    )
  }
}
