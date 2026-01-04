/**
 * Admin Newsletter Campaigns API
 * GET /api/admin/newsletter/campaigns - List campaigns
 * POST /api/admin/newsletter/campaigns - Create campaign
 */

import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { validateAdminAuth, adminAuthError } from '@/lib/middleware/admin-auth'

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
)

export async function GET(request: NextRequest) {
  const authResult = await validateAdminAuth(request)
  if (!authResult.success) {
    return adminAuthError(authResult)
  }

  const { searchParams } = new URL(request.url)
  const status = searchParams.get('status') || 'all'

  try {
    let query = supabase
      .from('newsletter_campaign')
      .select('*')
      .order('created_at', { ascending: false })

    if (status !== 'all') {
      query = query.eq('status', status)
    }

    const { data, error } = await query

    if (error) throw error

    return NextResponse.json({ campaigns: data || [] })

  } catch (error) {
    console.error('Error fetching campaigns:', error)
    return NextResponse.json(
      { error: 'Failed to fetch campaigns' },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  const authResult = await validateAdminAuth(request)
  if (!authResult.success || !authResult.context) {
    return adminAuthError(authResult)
  }

  try {
    const body = await request.json()
    const { name, subject, preview_text, content_html, content_text, target_audience } = body

    if (!name || !subject || !content_html) {
      return NextResponse.json(
        { error: 'Name, subject, and content are required' },
        { status: 400 }
      )
    }

    // Get recipient count
    const { count } = await supabase
      .from('newsletter_subscriber')
      .select('id', { count: 'exact', head: true })
      .eq('status', 'active')

    const { data, error } = await supabase
      .from('newsletter_campaign')
      .insert({
        name,
        subject,
        preview_text,
        content_html,
        content_text,
        target_audience: target_audience || 'all',
        total_recipients: count || 0,
        created_by: authResult.context.userId
      })
      .select()
      .single()

    if (error) throw error

    return NextResponse.json({ campaign: data })

  } catch (error) {
    console.error('Error creating campaign:', error)
    return NextResponse.json(
      { error: 'Failed to create campaign' },
      { status: 500 }
    )
  }
}
