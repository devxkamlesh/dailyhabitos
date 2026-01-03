/**
 * Admin Retry Failed Notifications API
 * POST /api/admin/notifications/retry - Retry failed notifications
 */

export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase/server'
import { validateAuth } from '@/lib/middleware/auth'

async function isAdmin(userId: string): Promise<boolean> {
  const supabase = createServiceClient()
  const { data } = await supabase
    .from('user_admin_role')
    .select('role_key')
    .eq('user_id', userId)
    .single()
  return data?.role_key === 'super_admin' || data?.role_key === 'admin'
}

export async function POST(req: NextRequest) {
  try {
    const authResult = await validateAuth(req)
    if (!authResult.success || !authResult.context) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    if (!(await isAdmin(authResult.context.userId))) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const supabase = createServiceClient()
    
    // Reset failed notifications to pending (max 3 retries)
    const { data, error } = await supabase
      .from('notification_queue')
      .update({ 
        status: 'pending',
        error_message: null,
        scheduled_at: new Date().toISOString()
      })
      .eq('status', 'failed')
      .lt('retry_count', 3)
      .select()

    if (error) {
      console.error('Retry error:', error)
      return NextResponse.json({ error: 'Database error' }, { status: 500 })
    }

    return NextResponse.json({ success: true, count: data?.length || 0 })
  } catch (error) {
    console.error('Admin retry POST error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
