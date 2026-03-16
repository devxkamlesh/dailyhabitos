/**
 * Admin API - Send Email Broadcast
 * POST /api/admin/broadcast/send
 * Send emails to users directly
 */

import { NextRequest, NextResponse } from 'next/server'
import { validateAdminAuth } from '@/lib/middleware/admin-auth'
import { createClient } from '@supabase/supabase-js'
import { sendEmailNotification } from '@/lib/notifications/service'

export const dynamic = 'force-dynamic'

function getServiceClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } }
  )
}

export async function POST(request: NextRequest) {
  const authResult = await validateAdminAuth(request)
  if (!authResult.success) {
    return NextResponse.json({ success: false, error: authResult.error }, { status: authResult.status || 401 })
  }

  try {
    const body = await request.json()
    const { subject, message, recipient, customEmails } = body

    if (!subject || !message) {
      return NextResponse.json({ success: false, error: 'Subject and message are required' }, { status: 400 })
    }

    const supabase = getServiceClient()
    let emails: string[] = []

    // Get recipient emails based on selection
    if (recipient === 'custom' && customEmails) {
      emails = customEmails
    } else if (recipient === 'active') {
      // Get active newsletter subscribers
      const { data: subscribers } = await supabase
        .from('newsletter_subscriber')
        .select('email')
        .eq('status', 'active')
        .eq('is_verified', true)
      
      emails = subscribers?.map(s => s.email) || []
    } else {
      // Get all users (not banned)
      const { data: users, error: usersError } = await supabase
        .from('user')
        .select('email')
        .eq('is_banned', false)
      
      if (usersError) {
        console.error('Error fetching users:', usersError)
      }
      
      console.log('Found users:', users?.length || 0)
      emails = users?.map(u => u.email).filter(Boolean) || []
    }

    if (emails.length === 0) {
      return NextResponse.json({ success: false, error: 'No recipients found' }, { status: 400 })
    }

    // Generate HTML email
    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
      </head>
      <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background: #f5f5f7; padding: 40px 20px; margin: 0;">
        <div style="max-width: 600px; margin: 0 auto; background: white; border-radius: 16px; padding: 32px; box-shadow: 0 2px 8px rgba(0,0,0,0.08);">
          <div style="margin-bottom: 24px;">
            <h1 style="margin: 0 0 16px; font-size: 24px; color: #1d1d1f;">${subject}</h1>
          </div>
          
          <div style="font-size: 16px; color: #1d1d1f; line-height: 1.6;">
            ${message}
          </div>
          
          <hr style="margin: 32px 0; border: none; border-top: 1px solid #e5e5e7;">
          
          <div style="text-align: center;">
            <a href="${process.env.NEXT_PUBLIC_APP_URL || 'https://dailyhabitos.online'}" 
               style="display: inline-block; background: #6366f1; color: white; padding: 12px 24px; border-radius: 8px; text-decoration: none; font-weight: 500;">
              Visit Daily Habit OS
            </a>
          </div>
          
          <hr style="margin: 32px 0; border: none; border-top: 1px solid #e5e5e7;">
          
          <p style="margin: 0; font-size: 12px; color: #86868b; text-align: center;">
            Daily Habit OS • <a href="${process.env.NEXT_PUBLIC_APP_URL || 'https://dailyhabitos.online'}/settings" style="color: #6366f1;">Manage preferences</a>
          </p>
        </div>
      </body>
      </html>
    `

    // Send emails (in batches to avoid rate limits)
    let sent = 0
    let failed = 0
    const batchSize = 10
    
    for (let i = 0; i < emails.length; i += batchSize) {
      const batch = emails.slice(i, i + batchSize)
      
      await Promise.all(
        batch.map(async (email) => {
          const result = await sendEmailNotification(email, subject, html)
          if (result.success) {
            sent++
          } else {
            failed++
            console.error(`Failed to send to ${email}:`, result.error)
          }
        })
      )
      
      // Small delay between batches
      if (i + batchSize < emails.length) {
        await new Promise(resolve => setTimeout(resolve, 1000))
      }
    }

    return NextResponse.json({
      success: true,
      sent,
      failed,
      total: emails.length
    })
  } catch (error) {
    console.error('Broadcast error:', error)
    return NextResponse.json({ success: false, error: 'Failed to send broadcast' }, { status: 500 })
  }
}
