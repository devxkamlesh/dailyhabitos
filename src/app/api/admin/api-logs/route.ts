import { NextRequest, NextResponse } from 'next/server'
import { createClient, createServiceClient } from '@/lib/supabase/server'

export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
  try {
    // Auth check
    const authClient = await createClient()
    const { data: { user } } = await authClient.auth.getUser()
    if (!user) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })
    }

    const supabase = createServiceClient()
    
    // Admin role check
    const { data: role } = await supabase
      .from('user_admin_role')
      .select('role_key')
      .eq('user_id', user.id)
      .or('expires_at.is.null,expires_at.gt.now()')
      .single()
    
    if (!role || !['super_admin', 'admin'].includes(role.role_key)) {
      return NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 })
    }

    // Get query params
    const { searchParams } = new URL(request.url)
    const page = parseInt(searchParams.get('page') || '1')
    const pageSize = parseInt(searchParams.get('pageSize') || '50')
    const search = searchParams.get('search') || ''
    const status = searchParams.get('status') || ''
    const method = searchParams.get('method') || ''
    const dateFrom = searchParams.get('dateFrom') || ''
    const dateTo = searchParams.get('dateTo') || ''
    const minResponseTime = searchParams.get('minResponseTime') || ''
    const maxResponseTime = searchParams.get('maxResponseTime') || ''

    // Build query
    let query = supabase
      .from('api_logs')
      .select('*', { count: 'exact' })
      .order('created_at', { ascending: false })

    // Apply filters
    if (search) {
      // Don't search user_id with ilike since it's UUID type
      query = query.or(`path.ilike.%${search}%,ip_address.ilike.%${search}%,error_message.ilike.%${search}%,user_agent.ilike.%${search}%`)
    }

    if (method) {
      query = query.eq('method', method)
    }

    if (status) {
      if (status === '2xx') {
        query = query.gte('status_code', 200).lt('status_code', 300)
      } else if (status === '3xx') {
        query = query.gte('status_code', 300).lt('status_code', 400)
      } else if (status === '4xx') {
        query = query.gte('status_code', 400).lt('status_code', 500)
      } else if (status === '5xx') {
        query = query.gte('status_code', 500)
      }
    }

    if (dateFrom) {
      query = query.gte('created_at', new Date(dateFrom).toISOString())
    }

    if (dateTo) {
      query = query.lte('created_at', new Date(dateTo).toISOString())
    }

    if (minResponseTime) {
      query = query.gte('response_time', parseInt(minResponseTime))
    }

    if (maxResponseTime) {
      query = query.lte('response_time', parseInt(maxResponseTime))
    }

    // Paginate
    const from = (page - 1) * pageSize
    const to = from + pageSize - 1
    query = query.range(from, to)

    const { data, error, count } = await query

    if (error) {
      console.error('API Logs query error:', error)
      return NextResponse.json(
        { success: false, error: error.message },
        { status: 500 }
      )
    }

    const total = count || 0
    const totalPages = Math.ceil(total / pageSize)

    return NextResponse.json({
      success: true,
      data: {
        data: data || [],
        total,
        page,
        pageSize,
        totalPages,
      },
    })
  } catch (error) {
    console.error('API Logs error:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to fetch logs' },
      { status: 500 }
    )
  }
}

// Endpoint to get analytics summary
export async function POST(request: NextRequest) {
  try {
    // Auth check
    const authClient = await createClient()
    const { data: { user } } = await authClient.auth.getUser()
    if (!user) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })
    }

    const supabase = createServiceClient()
    
    // Admin role check
    const { data: role } = await supabase
      .from('user_admin_role')
      .select('role_key')
      .eq('user_id', user.id)
      .or('expires_at.is.null,expires_at.gt.now()')
      .single()
    
    if (!role || !['super_admin', 'admin'].includes(role.role_key)) {
      return NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 })
    }

    const body = await request.json()
    const { action } = body

    if (action === 'summary') {
      // Get summary stats for last 24 hours
      const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString()

      const { data: logs, error } = await supabase
        .from('api_logs')
        .select('status_code, response_time, method, path, created_at')
        .gte('created_at', oneDayAgo)

      if (error) throw error

      const summary = {
        total: logs?.length || 0,
        success: logs?.filter(l => l.status_code >= 200 && l.status_code < 300).length || 0,
        errors: logs?.filter(l => l.status_code >= 400).length || 0,
        avgResponseTime: logs?.length 
          ? Math.round(logs.reduce((sum, l) => sum + l.response_time, 0) / logs.length)
          : 0,
        methodBreakdown: {
          GET: logs?.filter(l => l.method === 'GET').length || 0,
          POST: logs?.filter(l => l.method === 'POST').length || 0,
          PUT: logs?.filter(l => l.method === 'PUT').length || 0,
          PATCH: logs?.filter(l => l.method === 'PATCH').length || 0,
          DELETE: logs?.filter(l => l.method === 'DELETE').length || 0,
        },
      }

      return NextResponse.json({ success: true, data: summary })
    }

    if (action === 'cleanup') {
      // Clean up old logs (older than 30 days)
      const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString()
      
      const { error } = await supabase
        .from('api_logs')
        .delete()
        .lt('created_at', thirtyDaysAgo)

      if (error) throw error

      return NextResponse.json({ success: true, message: 'Old logs cleaned up' })
    }

    return NextResponse.json({ success: false, error: 'Invalid action' }, { status: 400 })
  } catch (error) {
    console.error('API Logs POST error:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to process request' },
      { status: 500 }
    )
  }
}
