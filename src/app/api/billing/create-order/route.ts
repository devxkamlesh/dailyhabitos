/**
 * Create Order API Route
 * POST /api/billing/create-order - Create a new payment order with Razorpay
 */

export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from 'next/server'
import { validateAuth } from '@/lib/middleware/auth'
import { rateLimit, getRateLimitHeaders } from '@/lib/middleware/rate-limit'
import { PLAN_PRICING, type PlanType } from '@/lib/services/plan-service'
import { createClient } from '@supabase/supabase-js'
import { env } from '@/lib/config/env'
import { z } from 'zod'
import Razorpay from 'razorpay'

const createOrderSchema = z.object({
  plan: z.enum(['pro', 'premium']),
  durationMonths: z.number().int().positive().refine((val) => [1, 12].includes(val), {
    message: 'Duration must be 1 (monthly) or 12 (yearly)',
  }),
  paymentProvider: z.enum(['razorpay']).default('razorpay'),
  couponCode: z.string().optional(),
})

function getServiceClient() {
  return createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_KEY || env.SUPABASE_ANON_KEY, {
    auth: { autoRefreshToken: false, persistSession: false },
  })
}

export async function POST(request: NextRequest) {
  try {
    // Rate limiting
    const rateLimitResult = await rateLimit(request, 'api')
    if (!rateLimitResult.allowed) {
      return NextResponse.json(
        { success: false, error: 'Too many requests' },
        { status: 429, headers: getRateLimitHeaders(rateLimitResult) }
      )
    }

    // Authentication
    const authResult = await validateAuth(request)
    if (!authResult.success || !authResult.context) {
      return NextResponse.json(
        { success: false, error: authResult.error },
        { status: authResult.status || 401 }
      )
    }

    const { userId } = authResult.context

    // Parse body with error handling
    let body
    try {
      const text = await request.text()
      if (!text || text.trim() === '') {
        return NextResponse.json(
          { success: false, error: 'Request body is empty' },
          { status: 400 }
        )
      }
      body = JSON.parse(text)
    } catch (parseError) {
      console.error('JSON parse error:', parseError)
      return NextResponse.json(
        { success: false, error: 'Invalid JSON in request body' },
        { status: 400 }
      )
    }

    const validation = createOrderSchema.safeParse(body)

    if (!validation.success) {
      return NextResponse.json(
        { success: false, error: validation.error.errors[0].message },
        { status: 400 }
      )
    }

    const { plan, durationMonths, couponCode } = validation.data

    // Calculate base price
    const pricing = PLAN_PRICING[plan as PlanType]
    let amount: number = durationMonths === 12 ? pricing.yearly : pricing.monthly
    let appliedCoupon = null

    // Apply coupon if provided
    if (couponCode) {
      const supabaseForCoupon = getServiceClient()
      const { data: coupon } = await supabaseForCoupon
        .from('coupon')
        .select('*')
        .eq('code', couponCode.toUpperCase())
        .eq('is_active', true)
        .single()

      if (coupon) {
        // Check if coupon is valid
        const now = new Date()
        const startsAt = coupon.starts_at ? new Date(coupon.starts_at) : null
        const expiresAt = coupon.expires_at ? new Date(coupon.expires_at) : null
        const isValidDate = (!startsAt || now >= startsAt) && (!expiresAt || now <= expiresAt)
        const hasUsesLeft = !coupon.max_uses || coupon.uses_count < coupon.max_uses

        // Check user-specific usage
        const { data: userUsage } = await supabaseForCoupon
          .from('coupon_usage')
          .select('id')
          .eq('coupon_id', coupon.id)
          .eq('user_id', userId)

        const userUsageCount = userUsage?.length || 0
        const canUserUse = userUsageCount < (coupon.max_uses_per_user || 999999)

        // Check plan and cycle restrictions
        const billingCycle = durationMonths === 12 ? 'yearly' : 'monthly'
        const isPlanValid = !coupon.applicable_plans || coupon.applicable_plans.length === 0 || coupon.applicable_plans.includes(plan)
        const isCycleValid = !coupon.applicable_cycles || coupon.applicable_cycles.length === 0 || coupon.applicable_cycles.includes(billingCycle)

        if (isValidDate && hasUsesLeft && canUserUse && isPlanValid && isCycleValid) {
          // Calculate discount
          if (coupon.discount_type === 'percentage') {
            const discountAmount = Math.round(amount * (coupon.discount_value / 100))
            amount = Math.max(1, amount - discountAmount) // Minimum ₹1
          } else {
            amount = Math.max(1, amount - coupon.discount_value) // Minimum ₹1
          }
          appliedCoupon = {
            id: coupon.id,
            code: coupon.code,
            discount_type: coupon.discount_type,
            discount_value: coupon.discount_value,
          }
        } else {
          console.log('Coupon validation failed:', { isValidDate, hasUsesLeft, canUserUse, isPlanValid, isCycleValid })
        }
      }
    }

    // Initialize Razorpay
    const razorpay = new Razorpay({
      key_id: process.env.RAZORPAY_KEY_ID!,
      key_secret: process.env.RAZORPAY_KEY_SECRET!,
    })

    // Create Razorpay order
    const razorpayOrder = await razorpay.orders.create({
      amount: amount * 100, // Razorpay expects amount in paise
      currency: 'INR',
      receipt: `order_${Date.now()}`,
      notes: {
        user_id: userId,
        plan,
        duration_months: durationMonths.toString(),
      },
    })

    // Store order in database (V2: payment_order table)
    const supabase = getServiceClient()
    const { data: newOrder, error: dbError } = await supabase.from('payment_order').insert({
      user_id: userId,
      provider_order_id: razorpayOrder.id,
      amount,
      currency: 'INR',
      status: 'created',
      plan_key: plan,
      billing_cycle: durationMonths === 12 ? 'yearly' : 'monthly',
      payment_provider: 'razorpay',
      coupon_id: appliedCoupon?.id || null,
    }).select('id').single()

    if (dbError) {
      console.error('Error storing order:', dbError)
      return NextResponse.json({ success: false, error: 'Failed to create order in database' }, { status: 500 })
    }

    // Track coupon usage ONLY after order is successfully created
    if (appliedCoupon && newOrder) {
      // Increment global usage count
      await supabase.rpc('increment_coupon_usage', { coupon_id: appliedCoupon.id })
      
      // Track user-specific usage
      await supabase.from('coupon_usage').insert({
        coupon_id: appliedCoupon.id,
        user_id: userId,
        order_id: newOrder.id,
      })
    }

    return NextResponse.json(
      {
        success: true,
        data: {
          orderId: razorpayOrder.id,
          amount,
          currency: 'INR',
          plan,
          durationMonths,
          coupon: appliedCoupon,
        },
      },
      { status: 201, headers: getRateLimitHeaders(rateLimitResult) }
    )
  } catch (error) {
    console.error('Create order error:', error)
    return NextResponse.json({ success: false, error: 'Failed to create order' }, { status: 500 })
  }
}

