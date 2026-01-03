/**
 * Admin Audit Logs API
 * GET /api/admin/audit-logs - Get paginated audit logs
 */

export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { validateAdminAuth } from '@/lib/middleware/admin-auth'

function getServiceClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } }
  )
}

export async function GET(request: NextRequest) {
  try {
    const authResult = await validateAdminAuth(request)
    if (!authResult.success) {
      return NextResponse.json({ success: false, error: authResult.error }, { status: authResult.status || 401 })
    }

    const { searchParams } = new URL(request.url)
    const page = Math.max(1, parseInt(searchParams.get('page') || '1'))
    const pageSize = Math.min(100, Math.max(10, parseInt(searchParams.get('pageSize') || '50')))
    const actionFilter = searchParams.get('action')
    const targetTypeFilter = searchParams.get('targetType')
    const adminIdFilter = searchParams.get('adminId')
    const startDate = searchParams.get('startDate')
    const endDate = searchParams.get('endDate')

    const supabase = getServiceClient()
    const offset = (page - 1) * pageSize

    // Build query
    let query = supabase
      .from('audit_log')
      .select('*', { count: 'exact' })
      .order('created_at', { ascending: false })

    // Apply filters
    if (actionFilter) {
      query = query.eq('action', actionFilter)
    }
    if (targetTypeFilter) {
      query = query.eq('target_type', targetTypeFilter)
    }
    if (adminIdFilter) {
      query = query.eq('actor_id', adminIdFilter)
    }
    if (startDate) {
      query = query.gte('created_at', startDate)
    }
    if (endDate) {
      query = query.lte('created_at', endDate)
    }

    // Only show admin actions (not system/cron)
    query = query.in('actor_type', ['admin', 'user'])

    // Apply pagination
    query = query.range(offset, offset + pageSize - 1)

    const { data: logs, count, error } = await query

    if (error) {
      console.error('Audit logs query error:', error)
      return NextResponse.json({ success: false, error: 'Failed to fetch audit logs' }, { status: 500 })
    }

    // Get admin emails for the logs
    const adminIds = [...new Set(logs?.filter(l => l.actor_id).map(l => l.actor_id) || [])]
    const { data: admins } = adminIds.length > 0
      ? await supabase.from('user').select('id, email').in('id', adminIds)
      : { data: [] }
    
    const adminMap = new Map(admins?.map(a => [a.id, a.email]) || [])

    // Format logs for response
    const formattedLogs = logs?.map(log => ({
      id: log.id,
      admin_id: log.actor_id,
      admin_email: log.actor_id ? adminMap.get(log.actor_id) || 'Unknown' : 'System',
      action: log.action,
      target_type: log.target_type,
      target_id: log.target_id,
      details: log.metadata,
      ip_address: log.ip_address?.toString() || null,
      created_at: log.created_at,
    })) || []

    const totalPages = Math.ceil((count || 0) / pageSize)

    return NextResponse.json({
      success: true,
      data: {
        data: formattedLogs,
        total: count || 0,
        page,
        pageSize,
        totalPages,
      },
    })
  } catch (error) {
    console.error('Audit logs GET error:', error)
    return NextResponse.json({ success: false, error: 'Failed to fetch audit logs' }, { status: 500 })
  }
}
