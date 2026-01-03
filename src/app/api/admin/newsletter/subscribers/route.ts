/**
 * Admin Newsletter Subscribers API
 * GET /api/admin/newsletter/subscribers - List all subscribers
 * DELETE /api/admin/newsletter/subscribers - Delete subscriber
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
  const search = searchParams.get('search') || ''
  const page = parseInt(searchParams.get('page') || '1')
  const limit = parseInt(searchParams.get('limit') || '50')
  const offset = (page - 1) * limit

  try {
    let query = supabase
      .from('newsletter_subscriber')
      .select('*', { count: 'exact' })
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1)

    if (status !== 'all') {
      query = query.eq('status', status)
    }

    if (search) {
      query = query.or(`email.ilike.%${search}%,name.ilike.%${search}%`)
    }

    const { data, error, count } = await query

    if (error) throw error

    // Get stats
    const { data: stats } = await supabase
      .from('newsletter_subscriber')
      .select('status')

    const statusCounts = {
      total: stats?.length || 0,
      active: stats?.filter(s => s.status === 'active').length || 0,
      unsubscribed: stats?.filter(s => s.status === 'unsubscribed').length || 0,
      bounced: stats?.filter(s => s.status === 'bounced').length || 0,
    }

    return NextResponse.json({
      subscribers: data || [],
      total: count || 0,
      page,
      limit,
      stats: statusCounts
    })

  } catch (error) {
    console.error('Error fetching subscribers:', error)
    return NextResponse.json(
      { error: 'Failed to fetch subscribers' },
      { status: 500 }
    )
  }
}

export async function DELETE(request: NextRequest) {
  const authResult = await validateAdminAuth(request)
  if (!authResult.success) {
    return adminAuthError(authResult)
  }

  try {
    const body = await request.json()
    const { id } = body

    if (!id) {
      return NextResponse.json({ error: 'Subscriber ID required' }, { status: 400 })
    }

    const { error } = await supabase
      .from('newsletter_subscriber')
      .delete()
      .eq('id', id)

    if (error) throw error

    return NextResponse.json({ success: true })

  } catch (error) {
    console.error('Error deleting subscriber:', error)
    return NextResponse.json(
      { error: 'Failed to delete subscriber' },
      { status: 500 }
    )
  }
}
