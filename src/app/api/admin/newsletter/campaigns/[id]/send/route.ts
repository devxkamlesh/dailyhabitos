/**
 * Send Newsletter Campaign API
 * POST /api/admin/newsletter/campaigns/[id]/send
 */

import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { validateAdminAuth, adminAuthError } from '@/lib/middleware/admin-auth'
import { Resend } from 'resend'

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
)

// Initialize Resend for email sending
const resend = process.env.RESEND_API_KEY ? new Resend(process.env.RESEND_API_KEY) : null

interface Subscriber {
  id: string
  email: string
  name?: string
  emails_received?: number
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const authResult = await validateAdminAuth(request)
  if (!authResult.success) {
    return adminAuthError(authResult)
  }

  const { id } = await params

  try {
    // Get campaign
    const { data: campaign, error: campaignError } = await supabase
      .from('newsletter_campaign')
      .select('*')
      .eq('id', id)
      .single()

    if (campaignError || !campaign) {
      return NextResponse.json({ error: 'Campaign not found' }, { status: 404 })
    }

    if (campaign.status === 'sent') {
      return NextResponse.json({ error: 'Campaign already sent' }, { status: 400 })
    }

    // Get active subscribers
    const { data: subscribers, error: subError } = await supabase
      .from('newsletter_subscriber')
      .select('id, email, name, emails_received')
      .eq('status', 'active')

    if (subError) throw subError

    if (!subscribers || subscribers.length === 0) {
      return NextResponse.json({ error: 'No active subscribers' }, { status: 400 })
    }

    // Check if Resend is configured
    if (!resend) {
      return NextResponse.json({ 
        error: 'Email service not configured. Please set RESEND_API_KEY environment variable.' 
      }, { status: 503 })
    }

    // Update campaign status to sending
    await supabase
      .from('newsletter_campaign')
      .update({
        status: 'sending',
        total_recipients: subscribers.length
      })
      .eq('id', id)

    // Create send logs for each subscriber
    const sendLogs = subscribers.map((sub: Subscriber) => ({
      campaign_id: id,
      subscriber_id: sub.id,
      email: sub.email,
      status: 'pending'
    }))

    await supabase
      .from('newsletter_send_log')
      .insert(sendLogs)

    // Send emails via Resend
    const fromEmail = process.env.RESEND_FROM_EMAIL || 'Daily Habit OS <newsletter@dailyhabitos.online>'
    const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://dailyhabitos.online'
    
    let sentCount = 0
    let failedCount = 0
    
    for (const subscriber of subscribers as Subscriber[]) {
      try {
        // Personalize content with subscriber name
        let personalizedHtml = campaign.content_html || ''
        if (subscriber.name) {
          personalizedHtml = personalizedHtml.replace(/{{name}}/g, subscriber.name)
        }
        personalizedHtml = personalizedHtml.replace(/{{name}}/g, 'there') // fallback
        
        // Add unsubscribe footer
        const emailHtml = `
          ${personalizedHtml}
          <hr style="margin: 32px 0; border: none; border-top: 1px solid #e5e5e7;">
          <p style="font-size: 12px; color: #86868b; text-align: center;">
            You're receiving this because you subscribed to Daily Habit OS newsletter.<br>
            <a href="${appUrl}/newsletter/unsubscribe?email=${encodeURIComponent(subscriber.email)}" style="color: #6366f1;">Unsubscribe</a>
          </p>
        `

        // Send email via Resend
        const { error: sendError } = await resend.emails.send({
          from: fromEmail,
          to: subscriber.email,
          subject: campaign.subject,
          html: emailHtml,
        })

        if (sendError) {
          throw new Error(sendError.message)
        }
        
        // Update send log as sent
        await supabase
          .from('newsletter_send_log')
          .update({
            status: 'sent',
            sent_at: new Date().toISOString()
          })
          .eq('campaign_id', id)
          .eq('subscriber_id', subscriber.id)

        // Update subscriber stats
        await supabase
          .from('newsletter_subscriber')
          .update({
            last_email_sent_at: new Date().toISOString(),
            emails_received: (subscriber.emails_received || 0) + 1
          })
          .eq('id', subscriber.id)

        sentCount++
      } catch (err) {
        console.error(`Failed to send to ${subscriber.email}:`, err)
        failedCount++
        
        await supabase
          .from('newsletter_send_log')
          .update({
            status: 'failed',
            error_message: err instanceof Error ? err.message : String(err)
          })
          .eq('campaign_id', id)
          .eq('subscriber_id', subscriber.id)
      }
    }

    // Update campaign as sent
    await supabase
      .from('newsletter_campaign')
      .update({
        status: 'sent',
        sent_at: new Date().toISOString(),
        emails_sent: sentCount,
        emails_delivered: sentCount,
        emails_failed: failedCount
      })
      .eq('id', id)

    return NextResponse.json({
      success: true,
      sent: sentCount,
      failed: failedCount,
      total: subscribers.length
    })

  } catch (error) {
    console.error('Error sending campaign:', error)
    return NextResponse.json(
      { error: 'Failed to send campaign' },
      { status: 500 }
    )
  }
}
