import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createServiceClient } from '@/lib/supabase/server'

export const dynamic = 'force-dynamic'

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })

    const body = await request.json()
    const { code, plan_key, billing_cycle, amount } = body

    if (!code) {
      return NextResponse.json({ success: false, error: 'Coupon code is required' }, { status: 400 })
    }

    const serviceClient = createServiceClient()

    // Find coupon
    const { data: coupon, error } = await serviceClient
      .from('coupon')
      .select('*')
      .eq('code', code.toUpperCase())
      .eq('is_active', true)
      .single()

    if (error || !coupon) {
      return NextResponse.json({ success: false, error: 'Invalid coupon code' }, { status: 400 })
    }

    const now = new Date()

    // Check start date
    if (coupon.starts_at && new Date(coupon.starts_at) > now) {
      return NextResponse.json({ success: false, error: 'Coupon is not yet active' }, { status: 400 })
    }

    // Check expiry
    if (coupon.expires_at && new Date(coupon.expires_at) < now) {
      return NextResponse.json({ success: false, error: 'Coupon has expired' }, { status: 400 })
    }

    // Check max uses
    if (coupon.max_uses && coupon.uses_count >= coupon.max_uses) {
      return NextResponse.json({ success: false, error: 'Coupon usage limit reached' }, { status: 400 })
    }

    // Check user usage
    const { data: userUsage } = await serviceClient
      .from('coupon_usage')
      .select('id')
      .eq('coupon_id', coupon.id)
      .eq('user_id', user.id)

    if (userUsage && userUsage.length >= coupon.max_uses_per_user) {
      return NextResponse.json({ success: false, error: 'You have already used this coupon' }, { status: 400 })
    }

    // Check applicable plans
    if (coupon.applicable_plans && coupon.applicable_plans.length > 0 && plan_key) {
      if (!coupon.applicable_plans.includes(plan_key)) {
        return NextResponse.json({ success: false, error: 'Coupon not valid for this plan' }, { status: 400 })
      }
    }

    // Check applicable cycles
    if (coupon.applicable_cycles && coupon.applicable_cycles.length > 0 && billing_cycle) {
      if (!coupon.applicable_cycles.includes(billing_cycle)) {
        return NextResponse.json({ success: false, error: `Coupon only valid for ${coupon.applicable_cycles.join(' or ')} billing` }, { status: 400 })
      }
    }

    // Check min order amount
    if (coupon.min_order_amount && amount && amount < coupon.min_order_amount) {
      return NextResponse.json({ success: false, error: `Minimum order amount is ₹${coupon.min_order_amount}` }, { status: 400 })
    }

    // Calculate discount
    let discount = 0
    if (coupon.discount_type === 'percentage') {
      discount = amount ? Math.round((amount * coupon.discount_value) / 100) : coupon.discount_value
    } else {
      discount = coupon.discount_value
    }

    // Don't let discount exceed amount
    if (amount && discount > amount) {
      discount = amount
    }

    return NextResponse.json({
      success: true,
      data: {
        coupon_id: coupon.id,
        code: coupon.code,
        discount_type: coupon.discount_type,
        discount_value: coupon.discount_value,
        discount_amount: discount,
        description: coupon.description,
      }
    })
  } catch (error) {
    console.error('Coupon validate error:', error)
    return NextResponse.json({ success: false, error: 'Failed to validate coupon' }, { status: 500 })
  }
}
