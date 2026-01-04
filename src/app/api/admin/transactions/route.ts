import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createServiceClient } from '@/lib/supabase/server'
import { safeQueryParam, safeIntParam, paymentStatusSchema } from '@/lib/validation'

export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })

    const serviceClient = createServiceClient()
    
    // Check admin role
    const { data: role } = await serviceClient
      .from('user_admin_role')
      .select('role_key')
      .eq('user_id', user.id)
      .single()
    
    if (!role || !['super_admin', 'admin'].includes(role.role_key)) {
      return NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 })
    }

    const { searchParams } = new URL(request.url)
    
    // SECURITY FIX: Validate query parameters to prevent SQL injection
    const status = safeQueryParam(searchParams, 'status', paymentStatusSchema, 'all')
    const limit = safeIntParam(searchParams, 'limit', 1, 100, 100)
    const offset = safeIntParam(searchParams, 'offset', 0, 100000, 0)

    // Fetch payment transactions with order and user info
    let query = serviceClient
      .from('payment_transaction')
      .select(`
        *,
        user:user_id (
          id,
          email,
          user_profile (display_name)
        ),
        order:order_id (
          id,
          provider_order_id,
          plan_key,
          billing_cycle,
          payment_provider
        )
      `)
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1)

    // Only apply status filter if not 'all' (validated value)
    if (status !== 'all') {
      query = query.eq('status', status)
    }

    const { data: transactions, error } = await query

    if (error) {
      console.error('Error fetching transactions:', error)
      return NextResponse.json({ success: false, error: error.message }, { status: 500 })
    }

    // Get stats
    const { data: statsData } = await serviceClient
      .from('payment_transaction')
      .select('status, amount')

    const stats = {
      total: statsData?.length || 0,
      captured: statsData?.filter(t => t.status === 'captured').length || 0,
      failed: statsData?.filter(t => t.status === 'failed').length || 0,
      refunded: statsData?.filter(t => t.status === 'refunded').length || 0,
      totalCaptured: statsData?.filter(t => t.status === 'captured').reduce((sum, t) => sum + (t.amount || 0), 0) || 0,
      totalRefunded: statsData?.filter(t => t.status === 'refunded').reduce((sum, t) => sum + (t.amount || 0), 0) || 0,
    }

    return NextResponse.json({ success: true, data: transactions || [], stats })
  } catch (error) {
    console.error('Transactions GET error:', error)
    return NextResponse.json({ success: false, error: 'Failed to fetch transactions' }, { status: 500 })
  }
}
