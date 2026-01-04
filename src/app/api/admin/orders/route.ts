import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createServiceClient } from '@/lib/supabase/server'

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
    const status = searchParams.get('status')
    const limit = parseInt(searchParams.get('limit') || '100')
    const offset = parseInt(searchParams.get('offset') || '0')

    // Fetch payment orders with user info
    let query = serviceClient
      .from('payment_order')
      .select(`
        *,
        user:user_id (
          id,
          email,
          user_profile (display_name)
        ),
        payment_transaction (
          id,
          provider_payment_id,
          amount,
          status,
          created_at
        )
      `)
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1)

    if (status && status !== 'all') {
      query = query.eq('status', status)
    }

    const { data: orders, error, count } = await query

    if (error) {
      console.error('Error fetching orders:', error)
      return NextResponse.json({ success: false, error: error.message }, { status: 500 })
    }

    // Get stats
    const { data: statsData } = await serviceClient
      .from('payment_order')
      .select('status, amount')

    const stats = {
      total: statsData?.length || 0,
      created: statsData?.filter(o => o.status === 'created').length || 0,
      paid: statsData?.filter(o => o.status === 'paid').length || 0,
      failed: statsData?.filter(o => o.status === 'failed').length || 0,
      expired: statsData?.filter(o => o.status === 'expired').length || 0,
      refunded: statsData?.filter(o => o.status === 'refunded').length || 0,
      totalRevenue: statsData?.filter(o => o.status === 'paid').reduce((sum, o) => sum + (o.amount || 0), 0) || 0,
    }

    return NextResponse.json({ success: true, data: orders || [], stats, count })
  } catch (error) {
    console.error('Orders GET error:', error)
    return NextResponse.json({ success: false, error: 'Failed to fetch orders' }, { status: 500 })
  }
}
