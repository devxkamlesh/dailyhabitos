import webpush from 'web-push'
import { Resend } from 'resend'
import { createServiceClient } from '@/lib/supabase/server'

// Initialize VAPID
if (process.env.VAPID_PRIVATE_KEY && process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY) {
  webpush.setVapidDetails(
    process.env.VAPID_SUBJECT || 'mailto:support@dailyhabitos.online',
    process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY,
    process.env.VAPID_PRIVATE_KEY
  )
}

const resend = process.env.RESEND_API_KEY ? new Resend(process.env.RESEND_API_KEY) : null

export interface NotificationPayload {
  title: string
  body: string
  icon?: string
  url?: string
  id?: string
  data?: Record<string, unknown>
}

export interface PushSubscriptionData {
  endpoint: string
  p256dh: string
  auth: string
}

// Send push notification to a single subscription
export async function sendPushNotification(
  subscription: PushSubscriptionData,
  payload: NotificationPayload
): Promise<{ success: boolean; expired?: boolean; error?: string }> {
  try {
    await webpush.sendNotification(
      {
        endpoint: subscription.endpoint,
        keys: { p256dh: subscription.p256dh, auth: subscription.auth }
      },
      JSON.stringify(payload)
    )
    return { success: true }
  } catch (error: any) {
    if (error.statusCode === 410 || error.statusCode === 404) {
      return { success: false, expired: true }
    }
    console.error('Push notification error:', error.message)
    return { success: false, error: error.message }
  }
}

// Send email notification
export async function sendEmailNotification(
  to: string,
  subject: string,
  html: string
): Promise<{ success: boolean; error?: string }> {
  if (!resend) {
    console.warn('Resend not configured, skipping email')
    return { success: false, error: 'Email not configured' }
  }
  
  try {
    // Use onboarding@resend.dev for testing, or your verified domain
    const fromEmail = process.env.RESEND_FROM_EMAIL || 'Daily Habit OS <onboarding@resend.dev>'
    
    console.log('[Email] Sending email:', { to, subject, from: fromEmail })
    
    const result = await resend.emails.send({
      from: fromEmail,
      to,
      subject,
      html
    })
    
    console.log('[Email] Send result:', result)
    
    if (result.error) {
      console.error('[Email] Resend error:', result.error)
      return { success: false, error: result.error.message || 'Failed to send email' }
    }
    
    console.log('[Email] Email sent successfully, ID:', result.data?.id)
    return { success: true }
  } catch (error: any) {
    console.error('[Email] Exception:', error.message)
    return { success: false, error: error.message }
  }
}


// Send notification to a user (handles both push and email)
export async function sendNotificationToUser(
  userId: string,
  payload: NotificationPayload,
  channel: 'push' | 'email' | 'both' = 'push'
): Promise<{ push?: number; email?: boolean }> {
  const supabase = createServiceClient()
  const result: { push?: number; email?: boolean } = {}

  // Check user settings
  const { data: settings } = await supabase
    .from('user_notification_setting')
    .select('*')
    .eq('user_id', userId)
    .single()

  // Check quiet hours
  if (settings?.quiet_hours_enabled) {
    const now = new Date()
    const currentTime = now.toLocaleTimeString('en-US', { 
      hour12: false, 
      hour: '2-digit', 
      minute: '2-digit',
      timeZone: settings.timezone || 'Asia/Kolkata'
    })
    const start = settings.quiet_hours_start || '22:00'
    const end = settings.quiet_hours_end || '08:00'
    
    if (start > end) {
      // Overnight quiet hours (e.g., 22:00 - 08:00)
      if (currentTime >= start || currentTime < end) {
        console.log('Quiet hours active, skipping notification')
        return result
      }
    } else {
      // Same day quiet hours
      if (currentTime >= start && currentTime < end) {
        console.log('Quiet hours active, skipping notification')
        return result
      }
    }
  }

  // Send push notifications
  if ((channel === 'push' || channel === 'both') && (settings?.push_enabled !== false)) {
    const { data: subscriptions } = await supabase
      .from('push_subscription')
      .select('endpoint, p256dh, auth')
      .eq('user_id', userId)
      .eq('is_active', true)

    if (subscriptions?.length) {
      let sent = 0
      for (const sub of subscriptions) {
        const res = await sendPushNotification(sub, payload)
        if (res.success) sent++
        if (res.expired) {
          // Mark subscription as inactive
          await supabase
            .from('push_subscription')
            .update({ is_active: false })
            .eq('endpoint', sub.endpoint)
        }
      }
      result.push = sent
    }
  }

  // Send email
  if ((channel === 'email' || channel === 'both') && (settings?.email_enabled !== false)) {
    const { data: user } = await supabase
      .from('user')
      .select('email')
      .eq('id', userId)
      .single()

    if (user?.email) {
      const html = generateEmailHtml(payload)
      const res = await sendEmailNotification(user.email, payload.title, html)
      result.email = res.success
    }
  }

  // Log notification
  await supabase.from('notification_log').insert({
    user_id: userId,
    channel: channel === 'both' ? 'push' : channel,
    title: payload.title,
    body: payload.body,
    status: (result.push || result.email) ? 'delivered' : 'failed'
  })

  return result
}

// Generate email HTML
function generateEmailHtml(payload: NotificationPayload): string {
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://dailyhabitos.online'
  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
    </head>
    <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background: #f5f5f7; padding: 40px 20px;">
      <div style="max-width: 480px; margin: 0 auto; background: white; border-radius: 16px; padding: 32px; box-shadow: 0 2px 8px rgba(0,0,0,0.08);">
        <h1 style="margin: 0 0 16px; font-size: 24px; color: #1d1d1f;">${payload.title}</h1>
        <p style="margin: 0 0 24px; font-size: 16px; color: #6e6e73; line-height: 1.5;">${payload.body}</p>
        ${payload.url ? `<a href="${appUrl}${payload.url}" style="display: inline-block; background: #6366f1; color: white; padding: 12px 24px; border-radius: 8px; text-decoration: none; font-weight: 500;">Open App</a>` : ''}
        <hr style="margin: 32px 0; border: none; border-top: 1px solid #e5e5e7;">
        <p style="margin: 0; font-size: 12px; color: #86868b;">Daily Habit OS • <a href="${appUrl}/settings" style="color: #6366f1;">Manage notifications</a></p>
      </div>
    </body>
    </html>
  `
}

// Queue a notification for later processing
export async function queueNotification(
  userId: string,
  templateKey: string,
  variables: Record<string, string | number>,
  scheduledAt?: Date
) {
  const supabase = createServiceClient()
  
  // Get template
  const { data: template } = await supabase
    .from('notification_template')
    .select('*')
    .eq('key', templateKey)
    .eq('is_active', true)
    .single()

  if (!template) {
    console.error('Template not found:', templateKey)
    return null
  }

  // Replace variables in title and body
  let title = template.title
  let body = template.body
  for (const [key, value] of Object.entries(variables)) {
    title = title.replace(new RegExp(`{{${key}}}`, 'g'), String(value))
    body = body.replace(new RegExp(`{{${key}}}`, 'g'), String(value))
  }

  const { data, error } = await supabase
    .from('notification_queue')
    .insert({
      user_id: userId,
      template_key: templateKey,
      title,
      body,
      icon: template.icon,
      action_url: template.action_url,
      channel: template.channel === 'both' ? 'push' : template.channel,
      data: variables,
      scheduled_at: scheduledAt?.toISOString() || new Date().toISOString()
    })
    .select()
    .single()

  if (error) console.error('Queue error:', error)
  return data
}
