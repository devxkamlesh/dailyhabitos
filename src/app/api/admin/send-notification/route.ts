import { NextRequest, NextResponse } from 'next/server'
import { createClient, createServiceClient } from '@/lib/supabase/server'
import { sendNotificationToUser } from '@/lib/notifications/service'

export const dynamic = 'force-dynamic'

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    
    if (!user) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })
    }

    const serviceClient = createServiceClient()

    // Check admin permissions
    const { data: role } = await serviceClient
      .from('user_admin_role')
      .select('role_key')
      .eq('user_id', user.id)
      .single()

    if (!role || !['super_admin', 'admin'].includes(role.role_key)) {
      return NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 })
    }

    const body = await request.json()
    const { userIds, title, body: messageBody, url, channel, icon } = body

    if (!userIds || !Array.isArray(userIds) || userIds.length === 0) {
      return NextResponse.json({ success: false, error: 'No users selected' }, { status: 400 })
    }

    if (!title || !messageBody) {
      return NextResponse.json({ success: false, error: 'Title and body are required' }, { status: 400 })
    }

    let sent = 0
    let pushSent = 0
    let emailSent = 0
    const errors: string[] = []

    // Send notification to each user
    for (const userId of userIds) {
      try {
        const result = await sendNotificationToUser(
          userId,
          {
            title,
            body: messageBody,
            icon: icon || '🔔',
            url: url || undefined,
          },
          channel || 'push'
        )

        if (result.push || result.email) {
          sent++
          if (result.push) pushSent += result.push
          if (result.email) emailSent++
        }

        // Also create in-app notification
        await serviceClient.from('notification').insert({
          user_id: userId,
          type: 'system',
          title,
          message: messageBody,
          icon: icon || '🔔',
          action_url: url || null,
          is_read: false,
        })

      } catch (error) {
        console.error(`Failed to send to ${userId}:`, error)
        errors.push(userId)
      }
    }

    // Log admin action
    await serviceClient.from('audit_log').insert({
      actor_id: user.id,
      action: 'send_notification',
      target_type: 'notification',
      target_id: null,
      details: {
        recipients: userIds.length,
        sent,
        channel,
        title,
      },
      ip_address: request.headers.get('x-forwarded-for') || 'unknown',
    })

    return NextResponse.json({
      success: true,
      sent,
      pushSent,
      emailSent,
      failed: errors.length,
      errors: errors.length > 0 ? errors : undefined,
    })

  } catch (error) {
    console.error('Send notification error:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to send notification' },
      { status: 500 }
    )
  }
}
