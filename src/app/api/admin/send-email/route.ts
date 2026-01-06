import { NextRequest, NextResponse } from 'next/server'
import { createClient, createServiceClient } from '@/lib/supabase/server'
import { sendEmailNotification } from '@/lib/notifications/service'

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
    const { userIds, emails, subject, body: emailBody, isHtml } = body

    if ((!userIds || userIds.length === 0) && (!emails || emails.length === 0)) {
      return NextResponse.json({ success: false, error: 'No recipients selected' }, { status: 400 })
    }

    if (!subject || !emailBody) {
      return NextResponse.json({ success: false, error: 'Subject and body are required' }, { status: 400 })
    }

    // Get email addresses if only userIds provided
    let recipientEmails = emails || []
    if (userIds && userIds.length > 0 && recipientEmails.length === 0) {
      const { data: users } = await serviceClient
        .from('user')
        .select('email')
        .in('id', userIds)

      recipientEmails = users?.map(u => u.email).filter(Boolean) || []
    }

    if (recipientEmails.length === 0) {
      return NextResponse.json({ success: false, error: 'No valid email addresses found' }, { status: 400 })
    }

    let sent = 0
    const errors: string[] = []

    // Generate HTML if plain text
    const htmlContent = isHtml ? emailBody : generatePlainTextHtml(subject, emailBody)

    // Send email to each recipient
    for (const email of recipientEmails) {
      try {
        const result = await sendEmailNotification(email, subject, htmlContent)
        
        if (result.success) {
          sent++
        } else {
          errors.push(`${email}: ${result.error}`)
        }
      } catch (error) {
        console.error(`Failed to send to ${email}:`, error)
        errors.push(email)
      }
    }

    // Log admin action
    await serviceClient.from('audit_log').insert({
      actor_id: user.id,
      action: 'send_email',
      target_type: 'email',
      target_id: null,
      details: {
        recipients: recipientEmails.length,
        sent,
        subject,
        isHtml,
      },
      ip_address: request.headers.get('x-forwarded-for') || 'unknown',
    })

    return NextResponse.json({
      success: true,
      sent,
      failed: errors.length,
      errors: errors.length > 0 ? errors : undefined,
    })

  } catch (error) {
    console.error('Send email error:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to send email' },
      { status: 500 }
    )
  }
}

function generatePlainTextHtml(subject: string, body: string): string {
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://dailyhabitos.online'
  
  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
    </head>
    <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background: #f5f5f7; padding: 40px 20px; margin: 0;">
      <div style="max-width: 600px; margin: 0 auto; background: white; border-radius: 16px; padding: 32px; box-shadow: 0 2px 8px rgba(0,0,0,0.08);">
        <div style="text-align: center; margin-bottom: 24px;">
          <h1 style="margin: 0; font-size: 24px; color: #1d1d1f;">${subject}</h1>
        </div>
        <div style="font-size: 16px; color: #1d1d1f; line-height: 1.6; white-space: pre-wrap;">${body}</div>
        <hr style="margin: 32px 0; border: none; border-top: 1px solid #e5e5e7;">
        <p style="margin: 0; font-size: 12px; color: #86868b; text-align: center;">
          Daily Habit OS • <a href="${appUrl}/settings" style="color: #6366f1;">Manage notifications</a>
        </p>
      </div>
    </body>
    </html>
  `
}
