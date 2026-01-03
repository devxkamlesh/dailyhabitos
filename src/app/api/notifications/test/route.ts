/**
 * Test Push Notification API
 * POST /api/notifications/test - Send test notification to self
 */

export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from 'next/server'
import { validateAuth } from '@/lib/middleware/auth'
import { rateLimit } from '@/lib/middleware/rate-limit'
import { sendNotificationToUser } from '@/lib/notifications/service'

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

    const result = await sendNotificationToUser(
      authResult.context.userId,
      {
        title: '🔔 Test Notification',
        body: 'Push notifications are working!',
        url: '/settings',
      },
      'push'
    )

    if (result.push && result.push > 0) {
      return NextResponse.json({ success: true, sent: result.push })
    }

    return NextResponse.json({ 
      success: false, 
      error: 'No active subscriptions found' 
    }, { status: 400 })
  } catch (error) {
    console.error('Test notification error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
