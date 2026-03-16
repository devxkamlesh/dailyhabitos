/**
 * Admin API - Test Email
 * POST /api/admin/notifications/test-email
 * Sends a test email to the admin's email
 */

export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase/server'
import { validateAuth } from '@/lib/middleware/auth'
import { sendEmailNotification } from '@/lib/notifications/service'

async function isAdmin(userId: string): Promise<boolean> {
  const supabase = createServiceClient()
  const { data } = await supabase
    .from('user_admin_role')
    .select('role_key')
    .eq('user_id', userId)
    .single()
  return data?.role_key === 'super_admin' || data?.role_key === 'admin'
}

export async function POST(req: NextRequest) {
  try {
    const authResult = await validateAuth(req)
    if (!authResult.success || !authResult.context) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    if (!(await isAdmin(authResult.context.userId))) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const supabase = createServiceClient()
    
    // Get admin's email
    const { data: user } = await supabase
      .from('user')
      .select('email')
      .eq('id', authResult.context.userId)
      .single()

    if (!user?.email) {
      return NextResponse.json({ error: 'No email found' }, { status: 400 })
    }

    // Get display name from profile
    const { data: profile } = await supabase
      .from('user_profile')
      .select('display_name')
      .eq('user_id', authResult.context.userId)
      .single()

    const displayName = profile?.display_name || 'Admin'

    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
      </head>
      <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background: #f5f5f7; padding: 40px 20px; margin: 0;">
        <div style="max-width: 480px; margin: 0 auto; background: white; border-radius: 16px; padding: 32px; box-shadow: 0 2px 8px rgba(0,0,0,0.08);">
          <div style="text-align: center; margin-bottom: 24px;">
            <div style="width: 64px; height: 64px; background: linear-gradient(135deg, #6366f1, #8b5cf6); border-radius: 16px; margin: 0 auto 16px; display: flex; align-items: center; justify-content: center;">
              <span style="font-size: 32px;">✉️</span>
            </div>
            <h1 style="margin: 0; font-size: 24px; color: #1d1d1f;">Email Test Successful!</h1>
          </div>
          
          <p style="margin: 0 0 16px; font-size: 16px; color: #6e6e73; line-height: 1.5; text-align: center;">
            Hey ${displayName}! Your email notifications are working correctly.
          </p>
          
          <div style="background: #f5f5f7; border-radius: 12px; padding: 16px; margin: 24px 0;">
            <p style="margin: 0 0 8px; font-size: 14px; color: #1d1d1f; font-weight: 500;">Configuration</p>
            <p style="margin: 0; font-size: 13px; color: #6e6e73;">
              Provider: Resend<br>
              Sender: onboarding@resend.dev<br>
              Time: ${new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })} IST
            </p>
          </div>

          <a href="${process.env.NEXT_PUBLIC_APP_URL || 'https://dailyhabitos.online'}/admin/notifications" 
             style="display: block; text-align: center; background: #6366f1; color: white; padding: 12px 24px; border-radius: 8px; text-decoration: none; font-weight: 500;">
            Back to Admin
          </a>
          
          <hr style="margin: 32px 0; border: none; border-top: 1px solid #e5e5e7;">
          <p style="margin: 0; font-size: 12px; color: #86868b; text-align: center;">
            Daily Habit OS • <a href="${process.env.NEXT_PUBLIC_APP_URL || 'https://dailyhabitos.online'}" style="color: #6366f1;">dailyhabitos.online</a>
          </p>
        </div>
      </body>
      </html>
    `

    const result = await sendEmailNotification(
      user.email,
      '✅ Email Test - Daily Habit OS',
      html
    )

    if (result.success) {
      return NextResponse.json({ success: true, email: user.email })
    }

    return NextResponse.json({ success: false, error: result.error }, { status: 500 })
  } catch (error) {
    console.error('Test email error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
