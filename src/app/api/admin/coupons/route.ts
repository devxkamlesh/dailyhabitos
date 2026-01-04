import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createServiceClient } from '@/lib/supabase/server'

export const dynamic = 'force-dynamic'

export async function GET() {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })

    const serviceClient = createServiceClient()
    
    const { data: role } = await serviceClient
      .from('user_admin_role')
      .select('role_key')
      .eq('user_id', user.id)
      .single()
    
    if (!role || !['super_admin', 'admin'].includes(role.role_key)) {
      return NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 })
    }

    const { data: coupons, error } = await serviceClient
      .from('coupon')
      .select('*')
      .order('created_at', { ascending: false })

    if (error) {
      console.error('Error fetching coupons:', error)
      return NextResponse.json({ success: false, error: error.message }, { status: 500 })
    }

    return NextResponse.json({ success: true, data: coupons || [] })
  } catch (error) {
    console.error('Coupons GET error:', error)
    return NextResponse.json({ success: false, error: 'Failed to fetch coupons' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })

    const serviceClient = createServiceClient()
    
    const { data: role } = await serviceClient
      .from('user_admin_role')
      .select('role_key')
      .eq('user_id', user.id)
      .single()
    
    if (!role || !['super_admin', 'admin'].includes(role.role_key)) {
      return NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 })
    }

    const body = await request.json()
    const { code, description, discount_type, discount_value, max_uses, max_uses_per_user, min_order_amount, is_active, starts_at, expires_at, applicable_plans, applicable_cycles } = body

    if (!code || !discount_value) {
      return NextResponse.json({ success: false, error: 'Code and discount value are required' }, { status: 400 })
    }

    const { data: coupon, error } = await serviceClient
      .from('coupon')
      .insert({
        code: code.toUpperCase(),
        description: description || null,
        discount_type: discount_type || 'percentage',
        discount_value,
        max_uses: max_uses || null,
        max_uses_per_user: max_uses_per_user || 1,
        min_order_amount: min_order_amount || null,
        is_active: is_active !== false,
        starts_at: starts_at || null,
        expires_at: expires_at || null,
        applicable_plans: applicable_plans || [],
        applicable_cycles: applicable_cycles || ['monthly', 'yearly'],
        created_by: user.id,
      })
      .select()
      .single()

    if (error) {
      console.error('Error creating coupon:', error)
      return NextResponse.json({ success: false, error: error.message }, { status: 500 })
    }

    return NextResponse.json({ success: true, data: coupon }, { status: 201 })
  } catch (error) {
    console.error('Coupons POST error:', error)
    return NextResponse.json({ success: false, error: 'Failed to create coupon' }, { status: 500 })
  }
}
