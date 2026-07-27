import { getServiceClient } from '@/lib/db/server'
import { NextRequest, NextResponse } from 'next/server'
import { validateAdminAuth, adminAuthError } from '@/lib/middleware/admin-auth'

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ userId: string }> }
) {
  try {
    // SECURITY: this endpoint had no authorization check at all, so anyone who could
    // reach it could lift a ban on any account. The check has to run before the
    // service client is built, because that client bypasses RLS.
    const authResult = await validateAdminAuth(request)
    if (!authResult.success || !authResult.context) {
      return adminAuthError(authResult)
    }

    const { userId } = await params
    const supabase = getServiceClient()

    // The acting admin comes from the verified session. This used to be read from
    // the request body, which meant the caller chose what the audit row said.
    const admin_id = authResult.context.userId

    // Build update data - start with required field
    const updateData: Record<string, unknown> = {
      is_banned: false,
      updated_at: new Date().toISOString()
    }

    // Try to check if ban columns exist
    try {
      const { data: userData } = await supabase
        .from('user')
        .select('id, ban_type')
        .eq('id', userId)
        .single()
      
      // If ban_type column exists, clear all ban fields
      if (userData && 'ban_type' in userData) {
        updateData.ban_type = null
        updateData.ban_reason = null
        updateData.banned_at = null
        updateData.banned_until = null
        updateData.banned_by = null
      }
    } catch {
      // Columns don't exist, just use is_banned
      console.log('Ban columns not found, using is_banned only')
    }

    // Update user to remove ban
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

    // Try to log to ban history (may fail if table doesn't exist)
    try {
      await supabase
        .from('user_ban_history')
        .insert({
          user_id: userId,
          action: 'unban',
          performed_by: admin_id
        })
    } catch {
      console.log('Ban history table not found, skipping history log')
    }

    return NextResponse.json({ 
      success: true, 
      message: 'User unbanned successfully',
      user: updateResult[0]
    })
  } catch (error) {
    console.error('Unban user error:', error)
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : 'Failed to unban user' },
      { status: 500 }
    )
  }
}
