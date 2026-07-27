/**
 * Admin Notification Queue API
 * GET /api/admin/notifications/queue - Get queue items
 * DELETE /api/admin/notifications/queue - Clear pending queue
 */

export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/db/server'
import { validateAdminAuth, adminAuthError } from '@/lib/middleware/admin-auth'

export async function GET(req: NextRequest) {
  try {
    const authResult = await validateAdminAuth(req)
    if (!authResult.success || !authResult.context) {
      return adminAuthError(authResult)
    }

    const supabase = createServiceClient()
    
    const { data: items, error } = await supabase
      .from('notification_queue')
      .select('*')
      .in('status', ['pending', 'processing'])
      .order('scheduled_at', { ascending: true })
      .limit(50)

    if (error) {
      console.error('Queue fetch error:', error)
      return NextResponse.json({ error: 'Database error' }, { status: 500 })
    }

    return NextResponse.json({ items: items || [] })
  } catch (error) {
    console.error('Admin queue GET error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const authResult = await validateAdminAuth(req)
    if (!authResult.success || !authResult.context) {
      return adminAuthError(authResult)
    }

    const supabase = createServiceClient()
    
    const { error } = await supabase
      .from('notification_queue')
      .delete()
      .eq('status', 'pending')

    if (error) {
      console.error('Queue clear error:', error)
      return NextResponse.json({ error: 'Database error' }, { status: 500 })
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Admin queue DELETE error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
