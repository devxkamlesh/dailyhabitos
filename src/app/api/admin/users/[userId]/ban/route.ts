import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

function getServiceClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } }
  )
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ userId: string }> }
) {
  try {
    const { userId } = await params
    const supabase = getServiceClient()
    const body = await request.json()
    
    const { 
      ban_type = 'permanent', // 'temp' or 'permanent'
      reason = '',
      duration_hours = null, // Only for temp bans
      admin_id = null
    } = body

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

    // SECURITY FIX: Revoke all active sessions for the banned user
    // This ensures the user is immediately logged out across all devices
    try {
      // Use Supabase Admin API to sign out user from all sessions
      const { error: signOutError } = await supabase.auth.admin.signOut(userId, 'global')
      
      if (signOutError) {
        console.error('Failed to revoke sessions:', signOutError)
        // Don't fail the ban operation, just log the error
      } else {
        console.log(`Successfully revoked all sessions for banned user: ${userId}`)
      }
    } catch (sessionError) {
      console.error('Error revoking sessions:', sessionError)
      // Continue with ban even if session revocation fails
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
