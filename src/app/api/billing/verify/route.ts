/**
 * Verify Payment API Route (V2 Schema)
 * POST /api/billing/verify - Verify Razorpay payment and activate plan
 */

export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from 'next/server'
import { validateAuth } from '@/lib/middleware/auth'
import { rateLimit, getRateLimitHeaders } from '@/lib/middleware/rate-limit'
import { createClient } from '@supabase/supabase-js'
import { env } from '@/lib/config/env'
import { z } from 'zod'
import crypto from 'crypto'

const verifyPaymentSchema = z.object({
  orderId: z.string().min(1, 'Order ID is required'),
  paymentId: z.string().min(1, 'Payment ID is required'),
  signature: z.string().min(1, 'Signature is required'),
})

function getServiceClient() {
  return createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_KEY || env.SUPABASE_ANON_KEY, {
    auth: { autoRefreshToken: false, persistSession: false },
  })
}

function verifyRazorpaySignature(orderId: string, paymentId: string, signature: string): { valid: boolean; error?: string } {
  const secret = process.env.RAZORPAY_KEY_SECRET

  if (!secret) {
    console.error('CRITICAL: RAZORPAY_KEY_SECRET is not configured')
    return { valid: false, error: 'Payment verification unavailable. Please contact support.' }
  }

  if (!/^[a-f0-9]{64}$/i.test(signature)) {
    return { valid: false, error: 'Invalid signature format' }
  }

  const body = orderId + '|' + paymentId
  const expectedSignature = crypto
    .createHmac('sha256', secret)
    .update(body)
    .digest('hex')

  const isValid = crypto.timingSafeEqual(
    Buffer.from(expectedSignature, 'hex'),
    Buffer.from(signature, 'hex')
  )

  return { valid: isValid }
}

export async function POST(request: NextRequest) {
  try {
    const rateLimitResult = await rateLimit(request, 'sensitive')
    if (!rateLimitResult.allowed) {
      return NextResponse.json(
        { success: false, error: 'Too many requests' },
        { status: 429, headers: getRateLimitHeaders(rateLimitResult) }
      )
    }

    const authResult = await validateAuth(request)
    if (!authResult.success || !authResult.context) {
      return NextResponse.json(
        { success: false, error: authResult.error },
        { status: authResult.status || 401 }
      )
    }

    const { userId } = authResult.context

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

    const validation = verifyPaymentSchema.safeParse(body)

    if (!validation.success) {
      return NextResponse.json(
        { success: false, error: validation.error.errors[0].message },
        { status: 400 }
      )
    }

    const { orderId, paymentId, signature } = validation.data

    const signatureResult = verifyRazorpaySignature(orderId, paymentId, signature)
    if (!signatureResult.valid) {
      console.error(`Payment signature verification failed for order ${orderId}`)
      return NextResponse.json(
        { success: false, error: signatureResult.error || 'Invalid payment signature' },
        { status: 400 }
      )
    }

    const supabase = getServiceClient()

    // V2: payment_order table uses provider_order_id
    // First, check if order exists and get its details
    const { data: existingOrder, error: fetchError } = await supabase
      .from('payment_order')
      .select('*')
      .eq('provider_order_id', orderId)
      .single()

    if (fetchError || !existingOrder) {
      console.error('Order lookup failed:', { orderId, userId, error: fetchError })
      return NextResponse.json({ 
        success: false, 
        error: 'Order not found. Please contact support if payment was deducted.' 
      }, { status: 404 })
    }

    // Verify order belongs to this user
    if (existingOrder.user_id !== userId) {
      console.error('Order user mismatch:', { orderId, expectedUser: userId, actualUser: existingOrder.user_id })
      return NextResponse.json({ 
        success: false, 
        error: 'Order verification failed' 
      }, { status: 403 })
    }

    // Check if already processed
    if (existingOrder.status === 'paid') {
      const { data: existingPlan } = await supabase
        .from('user_subscription')
        .select('plan_key, status, expires_at')
        .eq('user_id', userId)
        .eq('status', 'active')
        .single()

      return NextResponse.json({
        success: true,
        data: {
          plan: existingPlan?.plan_key,
          status: existingPlan?.status,
          expiresAt: existingPlan?.expires_at,
          alreadyProcessed: true,
        },
      })
    }

    // Update order status
    const { data: updatedOrder, error: updateError } = await supabase
      .from('payment_order')
      .update({
        status: 'paid',
        updated_at: new Date().toISOString(),
      })
      .eq('id', existingOrder.id)
      .eq('status', 'created')
      .select('*')
      .single()

    if (updateError || !updatedOrder) {
      console.error('Order update failed:', { orderId, error: updateError })
      return NextResponse.json({ 
        success: false, 
        error: 'Unable to process payment. Please contact support.' 
      }, { status: 500 })
    }

    // Store payment transaction (V2: payment_transaction table)
    await supabase.from('payment_transaction').insert({
      user_id: userId,
      order_id: updatedOrder.id,
      provider_payment_id: paymentId,
      provider_signature: signature,
      amount: updatedOrder.amount,
      currency: updatedOrder.currency || 'INR',
      status: 'captured',
    })

    // Calculate expiry date based on billing_cycle
    const expiresAt = new Date()
    if (updatedOrder.billing_cycle === 'yearly') {
      expiresAt.setFullYear(expiresAt.getFullYear() + 1)
    } else {
      expiresAt.setMonth(expiresAt.getMonth() + 1)
    }

    // V2: user_subscription table uses plan_key
    // Get existing subscription for this user
    const { data: existingPlan } = await supabase
      .from('user_subscription')
      .select('id, plan_key, status')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(1)
      .single()

    const subscriptionData = {
      plan_key: updatedOrder.plan_key,
      status: 'active',
      billing_cycle: updatedOrder.billing_cycle,
      price_paid: updatedOrder.amount,
      started_at: new Date().toISOString(),
      expires_at: expiresAt.toISOString(),
      payment_provider: 'razorpay',
      provider_subscription_id: paymentId,
      auto_renew: true,
      cancelled_at: null,
      scheduled_plan_key: null, // Clear any scheduled downgrade
      updated_at: new Date().toISOString(),
    }

    let planError

    if (existingPlan) {
      // Update existing subscription by ID
      const result = await supabase
        .from('user_subscription')
        .update(subscriptionData)
        .eq('id', existingPlan.id)
        .select()
      planError = result.error
    } else {
      // Insert new subscription
      const result = await supabase
        .from('user_subscription')
        .insert({ user_id: userId, ...subscriptionData })
        .select()
      planError = result.error
    }

    if (planError) {
      console.error('Error updating plan:', planError)
      await supabase
        .from('payment_order')
        .update({ status: 'failed', updated_at: new Date().toISOString() })
        .eq('provider_order_id', orderId)

      return NextResponse.json({ success: false, error: 'Failed to activate plan' }, { status: 500 })
    }

    // Log subscription history
    await supabase.from('subscription_history').insert({
      user_id: userId,
      action: existingPlan ? (existingPlan.plan_key !== updatedOrder.plan_key ? 'upgraded' : 'renewed') : 'subscribed',
      from_plan: existingPlan?.plan_key || null,
      to_plan: updatedOrder.plan_key,
      metadata: { order_id: orderId, payment_id: paymentId },
    })

    // Award plan badge if upgrading (not renewing same plan)
    let badgeAwarded: { name: string; icon: string; xp_reward: number; coin_reward: number } | null = null
    const isNewPlan = !existingPlan || existingPlan.plan_key !== updatedOrder.plan_key
    
    if (isNewPlan) {
      const badgeKey = updatedOrder.plan_key === 'premium' ? 'premium_member' : 'pro_member'
      
      // Check if user already has this badge
      const { data: existingBadge } = await supabase
        .from('user_achievement')
        .select('id')
        .eq('user_id', userId)
        .eq('achievement_key', badgeKey)
        .single()

      if (!existingBadge) {
        // Get badge definition
        const { data: badge } = await supabase
          .from('achievement_definition')
          .select('*')
          .eq('key', badgeKey)
          .single()

        if (badge) {
          // Award the badge
          const { error: badgeError } = await supabase
            .from('user_achievement')
            .insert({
              user_id: userId,
              achievement_key: badgeKey,
            })

          if (!badgeError) {
            badgeAwarded = {
              name: badge.name,
              icon: badge.icon || '🏆',
              xp_reward: badge.xp_reward || 0,
              coin_reward: badge.coin_reward || 0,
            }

            // Award XP and coins
            if (badge.xp_reward > 0 || badge.coin_reward > 0) {
              const { data: currentBalance } = await supabase
                .from('reward_balance')
                .select('xp, total_xp, coins')
                .eq('user_id', userId)
                .single()

              if (currentBalance) {
                await supabase
                  .from('reward_balance')
                  .update({
                    xp: (currentBalance.xp || 0) + (badge.xp_reward || 0),
                    total_xp: (currentBalance.total_xp || 0) + (badge.xp_reward || 0),
                    coins: (currentBalance.coins || 0) + (badge.coin_reward || 0),
                    updated_at: new Date().toISOString(),
                  })
                  .eq('user_id', userId)

                // Log reward transactions
                if (badge.xp_reward > 0) {
                  await supabase.from('reward_transaction').insert({
                    user_id: userId,
                    currency: 'xp',
                    amount: badge.xp_reward,
                    balance_after: (currentBalance.xp || 0) + badge.xp_reward,
                    source_type: 'achievement',
                    description: `Earned badge: ${badge.name}`,
                  })
                }
                if (badge.coin_reward > 0) {
                  await supabase.from('reward_transaction').insert({
                    user_id: userId,
                    currency: 'coins',
                    amount: badge.coin_reward,
                    balance_after: (currentBalance.coins || 0) + badge.coin_reward,
                    source_type: 'achievement',
                    description: `Earned badge: ${badge.name}`,
                  })
                }
              }
            }

            // Create notification
            await supabase.from('notification').insert({
              user_id: userId,
              type: 'achievement',
              title: 'Badge Unlocked!',
              body: `You earned the '${badge.name}' badge!`,
              data: { icon: badge.icon, action_url: '/achievements' },
            })

            console.log(`Badge awarded to user ${userId}`)
          }
        }
      }
    }

    return NextResponse.json(
      {
        success: true,
        data: {
          plan: updatedOrder.plan_key,
          status: 'active',
          expiresAt: expiresAt.toISOString(),
          badgeAwarded,
        },
      },
      { headers: getRateLimitHeaders(rateLimitResult) }
    )
  } catch (error) {
    console.error('Verify payment error:', error)
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 })
  }
}
