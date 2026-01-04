/**
 * Send Newsletter Campaign API
 * POST /api/admin/newsletter/campaigns/[id]/send
 */

import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { validateAdminAuth, adminAuthError } from '@/lib/middleware/admin-auth'

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
)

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
      .select('id, email, name')
      .eq('status', 'active')

    if (subError) throw subError

    if (!subscribers || subscribers.length === 0) {
      return NextResponse.json({ error: 'No active subscribers' }, { status: 400 })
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
    const sendLogs = subscribers.map(sub => ({
      campaign_id: id,
      subscriber_id: sub.id,
      email: sub.email,
      status: 'pending'
    }))

    await supabase
      .from('newsletter_send_log')
      .insert(sendLogs)

    // TODO: Actually send emails via Resend/SendGrid
    // For now, mark as sent
    let sentCount = 0
    for (const subscriber of subscribers) {
      try {
        // Simulate email send - replace with actual email service
        // await sendEmail(subscriber.email, campaign.subject, campaign.content_html)
        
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
            emails_received: (subscriber as { emails_received?: number }).emails_received || 0 + 1
          })
          .eq('id', subscriber.id)

        sentCount++
      } catch (err) {
        console.error(`Failed to send to ${subscriber.email}:`, err)
        await supabase
          .from('newsletter_send_log')
          .update({
            status: 'failed',
            error_message: String(err)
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
        emails_delivered: sentCount
      })
      .eq('id', id)

    return NextResponse.json({
      success: true,
      sent: sentCount,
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
