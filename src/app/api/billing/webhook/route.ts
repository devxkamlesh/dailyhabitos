/**
 * Razorpay Webhook Handler (V2 Schema)
 * POST /api/billing/webhook - Backup payment confirmation from Razorpay
 * 
 * SECURITY FIX: Implements idempotency and race condition protection
 * - Uses payment_id as idempotency key
 * - Records payment transactions for audit trail
 * - Uses optimistic locking with status checks
 * - Handles concurrent webhook deliveries safely
 */

export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { env } from '@/lib/config/env'
import crypto from 'crypto'

function getServiceClient() {
  // SECURITY: Only use service key, never fall back to anon key for payment processing
  if (!env.SUPABASE_SERVICE_KEY) {
    throw new Error('SUPABASE_SERVICE_ROLE_KEY is required for payment processing')
  }
  return createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_KEY, {
    auth: { autoRefreshToken: false, persistSession: false },
  })
}

/**
 * SECURITY FIX: Constant-time signature verification to prevent timing attacks
 * All code paths take approximately the same time regardless of where comparison fails
 */
function verifyWebhookSignature(body: string, signature: string): boolean {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET

  // SECURITY: Use constant-time operations even for error cases
  if (!secret) {
    console.error('CRITICAL: RAZORPAY_WEBHOOK_SECRET is not configured')
    // Still perform a dummy comparison to maintain constant time
    const dummyHash = crypto.createHmac('sha256', 'dummy').update(body).digest('hex')
    try {
      crypto.timingSafeEqual(Buffer.from(dummyHash), Buffer.from(signature || dummyHash))
    } catch {
      // Ignore - just ensuring constant time
    }
    return false
  }

  const expectedSignature = crypto
    .createHmac('sha256', secret)
    .update(body)
    .digest('hex')

  // SECURITY: Ensure both buffers are same length for timingSafeEqual
  // If lengths differ, pad the shorter one to prevent length-based timing leaks
  const expectedBuffer = Buffer.from(expectedSignature)
  const signatureBuffer = Buffer.from(signature || '')
  
  if (expectedBuffer.length !== signatureBuffer.length) {
    // Create equal-length buffers for constant-time comparison
    const maxLen = Math.max(expectedBuffer.length, signatureBuffer.length)
    const paddedExpected = Buffer.alloc(maxLen)
    const paddedSignature = Buffer.alloc(maxLen)
    expectedBuffer.copy(paddedExpected)
    signatureBuffer.copy(paddedSignature)
    
    // Always perform comparison even though we know it will fail
    crypto.timingSafeEqual(paddedExpected, paddedSignature)
    return false
  }

  try {
    return crypto.timingSafeEqual(expectedBuffer, signatureBuffer)
  } catch {
    return false
  }
}

interface RazorpayPaymentEntity {
  id: string
  order_id: string
  amount: number
  currency: string
  status: string
  method: string
  captured: boolean
}

interface RazorpayWebhookPayload {
  event: string
  payload: {
    payment?: { entity: RazorpayPaymentEntity }
    order?: { entity: { id: string; status: string } }
  }
}

export async function POST(request: NextRequest) {
  const requestId = crypto.randomUUID()
  
  try {
    const rawBody = await request.text()
    const signature = request.headers.get('x-razorpay-signature')

    if (!signature) {
      console.error(`[${requestId}] Webhook: Missing signature header`)
      return NextResponse.json({ error: 'Missing signature' }, { status: 400 })
    }

    if (!verifyWebhookSignature(rawBody, signature)) {
      console.error(`[${requestId}] Webhook: Invalid signature`)
      return NextResponse.json({ error: 'Invalid signature' }, { status: 401 })
    }

    const payload: RazorpayWebhookPayload = JSON.parse(rawBody)
    console.log(`[${requestId}] Webhook received: ${payload.event}`)

    switch (payload.event) {
      case 'payment.captured':
        return await handlePaymentCaptured(payload, requestId)
      case 'payment.failed':
        return await handlePaymentFailed(payload, requestId)
      case 'order.paid':
        return await handleOrderPaid(payload, requestId)
      default:
        console.log(`[${requestId}] Webhook: Unhandled event type: ${payload.event}`)
        return NextResponse.json({ received: true })
    }
  } catch (error) {
    console.error(`[${requestId}] Webhook error:`, error)
    // Return 200 to prevent Razorpay from retrying on our errors
    return NextResponse.json({ error: 'Processing error', requestId }, { status: 200 })
  }
}

/**
 * Handle payment.captured event with idempotency and race condition protection
 */
async function handlePaymentCaptured(payload: RazorpayWebhookPayload, requestId: string) {
  const payment = payload.payload.payment?.entity

  if (!payment) {
    console.error(`[${requestId}] Webhook: Missing payment entity`)
    return NextResponse.json({ error: 'Missing payment data' }, { status: 400 })
  }

  const { id: paymentId, order_id: orderId, amount, currency } = payment
  console.log(`[${requestId}] Webhook: Processing payment ${paymentId} for order ${orderId}`)

  let supabase
  try {
    supabase = getServiceClient()
  } catch (error) {
    console.error(`[${requestId}] Webhook: Service client error:`, error)
    return NextResponse.json({ error: 'Configuration error' }, { status: 500 })
  }

  // IDEMPOTENCY CHECK: Check if this payment was already processed
  const { data: existingTransaction } = await supabase
    .from('payment_transaction')
    .select('id, status')
    .eq('provider_payment_id', paymentId)
    .single()

  if (existingTransaction) {
    console.log(`[${requestId}] Webhook: Payment ${paymentId} already processed (idempotency check)`)
    return NextResponse.json({ 
      received: true, 
      status: 'already_processed',
      idempotent: true,
      requestId 
    })
  }

  // Get the order
  const { data: order, error: orderError } = await supabase
    .from('payment_order')
    .select('*')
    .eq('provider_order_id', orderId)
    .single()

  if (orderError || !order) {
    console.error(`[${requestId}] Webhook: Order ${orderId} not found`)
    return NextResponse.json({ received: true, status: 'order_not_found', requestId })
  }

  // Check if order is already in a final state
  if (order.status === 'paid' || order.status === 'refunded') {
    console.log(`[${requestId}] Webhook: Order ${orderId} already in final state: ${order.status}`)
    return NextResponse.json({ received: true, status: 'already_processed', requestId })
  }

  // RACE CONDITION FIX: Use atomic update with status check
  // This ensures only one concurrent request can update the order
  const { data: updatedOrder, error: updateError } = await supabase
    .from('payment_order')
    .update({
      status: 'paid',
      updated_at: new Date().toISOString(),
    })
    .eq('provider_order_id', orderId)
    .eq('status', 'created') // Only update if still in 'created' status
    .select('*')
    .single()

  if (updateError || !updatedOrder) {
    // Another concurrent request already processed this order
    console.log(`[${requestId}] Webhook: Order ${orderId} was updated by concurrent request`)
    return NextResponse.json({ 
      received: true, 
      status: 'concurrent_update',
      requestId 
    })
  }

  // AUDIT TRAIL: Record the payment transaction (idempotency record)
  const { error: transactionError } = await supabase
    .from('payment_transaction')
    .insert({
      user_id: updatedOrder.user_id,
      order_id: updatedOrder.id,
      provider_payment_id: paymentId,
      amount: amount,
      currency: currency || 'INR',
      status: 'captured',
      metadata: {
        webhook_request_id: requestId,
        captured_at: new Date().toISOString(),
        payment_method: payment.method,
      }
    })

  if (transactionError) {
    console.error(`[${requestId}] Webhook: Failed to record transaction:`, transactionError)
    // Continue with subscription activation even if transaction logging fails
  }

  // Activate subscription
  const userId = updatedOrder.user_id
  const expiresAt = new Date()
  
  // Calculate expiration based on billing cycle
  const durationMonths = updatedOrder.billing_cycle === 'yearly' ? 12 : 1
  expiresAt.setMonth(expiresAt.getMonth() + durationMonths)

  const subscriptionData = {
    plan_key: updatedOrder.plan_key,
    status: 'active',
    billing_cycle: updatedOrder.billing_cycle,
    price_paid: updatedOrder.amount,
    started_at: new Date().toISOString(),
    expires_at: expiresAt.toISOString(),
    payment_provider: 'razorpay',
    cancelled_at: null,
    updated_at: new Date().toISOString(),
  }

  // Check for existing subscription
  const { data: existingSubscription } = await supabase
    .from('user_subscription')
    .select('id')
    .eq('user_id', userId)
    .single()

  let subscriptionError

  if (existingSubscription) {
    // Update existing subscription
    const result = await supabase
      .from('user_subscription')
      .update(subscriptionData)
      .eq('user_id', userId)
    subscriptionError = result.error
  } else {
    // Create new subscription
    const result = await supabase
      .from('user_subscription')
      .insert({ user_id: userId, ...subscriptionData })
    subscriptionError = result.error
  }

  if (subscriptionError) {
    console.error(`[${requestId}] Webhook: Failed to activate plan for user ${userId}:`, subscriptionError)
    
    // Mark order as pending activation for manual review
    await supabase
      .from('payment_order')
      .update({ 
        status: 'pending_activation', 
        updated_at: new Date().toISOString() 
      })
      .eq('id', updatedOrder.id)

    return NextResponse.json({ 
      received: true, 
      status: 'activation_failed',
      requestId 
    })
  }

  // Record subscription history
  await supabase
    .from('subscription_history')
    .insert({
      user_id: userId,
      action: 'activated',
      to_plan: updatedOrder.plan_key,
      metadata: {
        payment_id: paymentId,
        order_id: orderId,
        webhook_request_id: requestId,
        billing_cycle: updatedOrder.billing_cycle,
        amount: updatedOrder.amount,
      }
    })

  console.log(`[${requestId}] Webhook: Successfully activated ${updatedOrder.plan_key} plan for user ${userId}`)

  return NextResponse.json({
    received: true,
    status: 'activated',
    plan: updatedOrder.plan_key,
    requestId,
  })
}

/**
 * Handle payment.failed event
 */
async function handlePaymentFailed(payload: RazorpayWebhookPayload, requestId: string) {
  const payment = payload.payload.payment?.entity

  if (!payment) {
    return NextResponse.json({ received: true, requestId })
  }

  const { id: paymentId, order_id: orderId } = payment
  
  let supabase
  try {
    supabase = getServiceClient()
  } catch (error) {
    console.error(`[${requestId}] Webhook: Service client error:`, error)
    return NextResponse.json({ error: 'Configuration error' }, { status: 500 })
  }

  // IDEMPOTENCY: Check if already recorded
  const { data: existingTransaction } = await supabase
    .from('payment_transaction')
    .select('id')
    .eq('provider_payment_id', paymentId)
    .single()

  if (existingTransaction) {
    console.log(`[${requestId}] Webhook: Failed payment ${paymentId} already recorded`)
    return NextResponse.json({ received: true, status: 'already_recorded', requestId })
  }

  // Get order for user_id
  const { data: order } = await supabase
    .from('payment_order')
    .select('id, user_id')
    .eq('provider_order_id', orderId)
    .single()

  if (order) {
    // Record failed transaction
    await supabase
      .from('payment_transaction')
      .insert({
        user_id: order.user_id,
        order_id: order.id,
        provider_payment_id: paymentId,
        amount: payment.amount,
        currency: payment.currency || 'INR',
        status: 'failed',
        metadata: {
          webhook_request_id: requestId,
          failed_at: new Date().toISOString(),
        }
      })
  }

  // Update order status (only if still in created state)
  const { data: updatedOrder } = await supabase
    .from('payment_order')
    .update({ 
      status: 'failed', 
      updated_at: new Date().toISOString() 
    })
    .eq('provider_order_id', orderId)
    .eq('status', 'created')
    .select('id')
    .single()

  if (updatedOrder) {
    console.log(`[${requestId}] Webhook: Marked order ${orderId} as failed`)
  } else {
    console.log(`[${requestId}] Webhook: Order ${orderId} already in different state`)
  }

  return NextResponse.json({ received: true, status: 'marked_failed', requestId })
}

/**
 * Handle order.paid event (informational only)
 */
async function handleOrderPaid(payload: RazorpayWebhookPayload, requestId: string) {
  const order = payload.payload.order?.entity

  if (!order) {
    return NextResponse.json({ received: true, requestId })
  }

  console.log(`[${requestId}] Webhook: Order ${order.id} marked as paid by Razorpay`)

  return NextResponse.json({ received: true, requestId })
}
