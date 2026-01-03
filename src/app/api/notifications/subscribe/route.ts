/**
 * Push Subscription API Routes
 * POST /api/notifications/subscribe - Subscribe to push notifications
 * DELETE /api/notifications/subscribe - Unsubscribe from push notifications
 */

export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { validateAuth } from '@/lib/middleware/auth'
import { rateLimit } from '@/lib/middleware/rate-limit'
import { createServiceClient } from '@/lib/supabase/server'

const subscribeSchema = z.object({
  endpoint: z.string().url(),
  p256dh: z.string().min(1),
  auth: z.string().min(1),
  browser: z.string().optional(),
  os: z.string().optional(),
})

export async function POST(req: NextRequest) {
  try {
    const authResult = await validateAuth(req)
    if (!authResult.success || !authResult.context) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const rateLimitResult = await rateLimit(req, 'api')
    if (!rateLimitResult.allowed) {
      return NextResponse.json({ error: 'Rate limit exceeded' }, { status: 429 })
    }

    const body = await req.json()
    const validation = subscribeSchema.safeParse(body)
    if (!validation.success) {
      return NextResponse.json({ error: 'Invalid request', details: validation.error.errors }, { status: 400 })
    }

    const { endpoint, p256dh, auth, browser, os } = validation.data
    const supabase = createServiceClient()
    const userId = authResult.context.userId

    // Upsert subscription
    const { data, error } = await supabase
      .from('push_subscription')
      .upsert({
        user_id: userId,
        endpoint,
        p256dh,
        auth,
        browser,
        os,
        is_active: true,
        last_used_at: new Date().toISOString(),
      }, {
        onConflict: 'user_id,endpoint',
      })
      .select()
      .single()

    if (error) {
      console.error('Subscribe error:', error)
      return NextResponse.json({ error: 'Failed to subscribe' }, { status: 500 })
    }

    // Upsert user_notification_setting with push_enabled = true
    await supabase
      .from('user_notification_setting')
      .upsert({
        user_id: userId,
        push_enabled: true,
        updated_at: new Date().toISOString(),
      }, {
        onConflict: 'user_id',
      })

    // Also sync to user_setting for backward compatibility
    await supabase
      .from('user_setting')
      .upsert({
        user_id: userId,
        notifications_enabled: true,
        updated_at: new Date().toISOString(),
      }, {
        onConflict: 'user_id',
      })

    return NextResponse.json({ success: true, subscription: data })
  } catch (error) {
    console.error('Subscribe error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const authResult = await validateAuth(req)
    if (!authResult.success || !authResult.context) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const supabase = createServiceClient()
    const userId = authResult.context.userId

    // Deactivate all subscriptions for user
    await supabase
      .from('push_subscription')
      .update({ is_active: false })
      .eq('user_id', userId)

    // Update user_notification_setting with push_enabled = false
    await supabase
      .from('user_notification_setting')
      .upsert({
        user_id: userId,
        push_enabled: false,
        updated_at: new Date().toISOString(),
      }, {
        onConflict: 'user_id',
      })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Unsubscribe error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
