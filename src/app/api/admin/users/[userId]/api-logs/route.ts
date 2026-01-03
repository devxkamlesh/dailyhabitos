import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createServiceClient } from '@/lib/supabase/server'

export const dynamic = 'force-dynamic'

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ userId: string }> }
) {
  try {
    const { userId } = await params
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })

    const serviceClient = createServiceClient()
    
    // Check admin
    const { data: role } = await serviceClient.from('user_admin_role').select('role_key').eq('user_id', user.id).single()
    if (!role || !['super_admin', 'admin'].includes(role.role_key)) {
      return NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 })
    }

    // Get API logs from api_logs table (correct table name)
    const { data: logs, error } = await serviceClient
      .from('api_logs')
      .select('id, path, method, status_code, response_time, ip_address, user_agent, error_message, created_at')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(100)

    if (error) {
      console.error('API logs query error:', error.message)
      return NextResponse.json({ success: true, data: [] })
    }

    // Transform to match expected interface (path -> endpoint for UI)
    const transformedLogs = (logs || []).map(log => ({
      id: log.id,
      endpoint: log.path,
      method: log.method,
      status_code: log.status_code,
      response_time: log.response_time,
      ip_address: log.ip_address,
      user_agent: log.user_agent,
      error_message: log.error_message,
      created_at: log.created_at,
    }))

    return NextResponse.json({ success: true, data: transformedLogs })
  } catch (error) {
    console.error('Error fetching API logs:', error)
    return NextResponse.json({ success: true, data: [] })
  }
}
