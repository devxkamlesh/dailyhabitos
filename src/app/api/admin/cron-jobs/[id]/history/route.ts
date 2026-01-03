import { NextRequest, NextResponse } from 'next/server'
import { createClient, createServiceClient } from '@/lib/supabase/server'

export const dynamic = 'force-dynamic'

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    
    if (!user) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })
    }

    const serviceClient = createServiceClient()

    // Check admin
    const { data: role } = await serviceClient
      .from('user_admin_role')
      .select('role_key')
      .eq('user_id', user.id)
      .single()

    if (!role || !['super_admin', 'admin'].includes(role.role_key)) {
      return NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 })
    }

    // Get job execution history
    const { data: logs, error } = await serviceClient
      .from('cron_job_log')
      .select(`
        id,
        status,
        duration,
        error_message,
        output,
        triggered_by,
        created_at
      `)
      .eq('job_id', id)
      .order('created_at', { ascending: false })
      .limit(50)

    if (error) {
      // Table might not exist yet
      return NextResponse.json({ success: true, data: [] })
    }

    return NextResponse.json({ success: true, data: logs || [] })
  } catch (error) {
    console.error('Cron job history error:', error)
    return NextResponse.json({ success: false, error: 'Failed to fetch history' }, { status: 500 })
  }
}
