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

    const { plan, durationMonths } = validation.data

    // Calculate price
    const pricing = PLAN_PRICING[plan as PlanType]
    const amount = durationMonths === 12 ? pricing.yearly : pricing.monthly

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
    const { error: dbError } = await supabase.from('payment_order').insert({
      user_id: userId,
      provider_order_id: razorpayOrder.id,
      amount,
      currency: 'INR',
      status: 'created',
      plan_key: plan,
      billing_cycle: durationMonths === 12 ? 'yearly' : 'monthly',
      payment_provider: 'razorpay',
    })

    if (dbError) {
      console.error('Error storing order:', dbError)
      // Continue anyway - order is created in Razorpay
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
        },
      },
      { status: 201, headers: getRateLimitHeaders(rateLimitResult) }
    )
  } catch (error) {
    console.error('Create order error:', error)
    return NextResponse.json({ success: false, error: 'Failed to create order' }, { status: 500 })
  }
}

