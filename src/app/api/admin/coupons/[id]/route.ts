import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createServiceClient } from '@/lib/supabase/server'

export const dynamic = 'force-dynamic'

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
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
    const updates: Record<string, unknown> = { updated_at: new Date().toISOString() }

    if (body.code !== undefined) updates.code = body.code.toUpperCase()
    if (body.description !== undefined) updates.description = body.description
    if (body.discount_type !== undefined) updates.discount_type = body.discount_type
    if (body.discount_value !== undefined) updates.discount_value = body.discount_value
    if (body.max_uses !== undefined) updates.max_uses = body.max_uses
    if (body.max_uses_per_user !== undefined) updates.max_uses_per_user = body.max_uses_per_user
    if (body.min_order_amount !== undefined) updates.min_order_amount = body.min_order_amount
    if (body.is_active !== undefined) updates.is_active = body.is_active
    if (body.starts_at !== undefined) updates.starts_at = body.starts_at || null
    if (body.expires_at !== undefined) updates.expires_at = body.expires_at || null
    if (body.applicable_plans !== undefined) updates.applicable_plans = body.applicable_plans
    if (body.applicable_cycles !== undefined) updates.applicable_cycles = body.applicable_cycles

    const { data: coupon, error } = await serviceClient
      .from('coupon')
      .update(updates)
      .eq('id', id)
      .select()
      .single()

    if (error) {
      console.error('Error updating coupon:', error)
      return NextResponse.json({ success: false, error: error.message }, { status: 500 })
    }

    return NextResponse.json({ success: true, data: coupon })
  } catch (error) {
    console.error('Coupon PATCH error:', error)
    return NextResponse.json({ success: false, error: 'Failed to update coupon' }, { status: 500 })
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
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

    // Delete usage records first
    await serviceClient.from('coupon_usage').delete().eq('coupon_id', id)

    const { error } = await serviceClient
      .from('coupon')
      .delete()
      .eq('id', id)

    if (error) {
      console.error('Error deleting coupon:', error)
      return NextResponse.json({ success: false, error: error.message }, { status: 500 })
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Coupon DELETE error:', error)
    return NextResponse.json({ success: false, error: 'Failed to delete coupon' }, { status: 500 })
  }
}
