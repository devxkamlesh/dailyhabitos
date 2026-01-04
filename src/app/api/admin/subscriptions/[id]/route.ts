import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createClient as createSupabaseClient } from '@supabase/supabase-js'
import { env } from '@/lib/config/env'

function getServiceClient() {
  return createSupabaseClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_KEY || env.SUPABASE_ANON_KEY, {
    auth: { autoRefreshToken: false, persistSession: false },
  })
}

// Cancel subscription
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })

    const serviceClient = getServiceClient()
    
    // Check if requester is admin
    const { data: requesterRole } = await serviceClient
      .from('user_admin_role')
      .select('role_key')
      .eq('user_id', user.id)
      .single()
    
    if (!requesterRole || !['super_admin', 'admin'].includes(requesterRole.role_key)) {
      return NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 })
    }

    // Update subscription status to cancelled
    const { data, error } = await serviceClient
      .from('user_subscription')
      .update({
        status: 'cancelled',
        cancelled_at: new Date().toISOString(),
      })
      .eq('id', id)
      .select()
      .single()

    if (error) throw error

    return NextResponse.json({ success: true, data })
  } catch (error) {
    console.error('Error cancelling subscription:', error)
    return NextResponse.json({ success: false, error: 'Failed to cancel subscription' }, { status: 500 })
  }
}

// Update subscription (extend, change plan, reactivate)
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })

    const serviceClient = getServiceClient()
    
    // Check if requester is admin
    const { data: requesterRole } = await serviceClient
      .from('user_admin_role')
      .select('role_key')
      .eq('user_id', user.id)
      .single()
    
    if (!requesterRole || !['super_admin', 'admin'].includes(requesterRole.role_key)) {
      return NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 })
    }

    const body = await request.json()
    const { plan_key, status, expires_at, extend_days } = body

    // Get current subscription
    const { data: currentSub } = await serviceClient
      .from('user_subscription')
      .select('*')
      .eq('id', id)
      .single()

    if (!currentSub) {
      return NextResponse.json({ success: false, error: 'Subscription not found' }, { status: 404 })
    }

    // Build update object
    const updates: Record<string, unknown> = {}
    
    if (plan_key) updates.plan_key = plan_key
    if (status) {
      updates.status = status
      if (status === 'active') updates.cancelled_at = null
      if (status === 'cancelled') updates.cancelled_at = new Date().toISOString()
    }
    if (expires_at) updates.expires_at = expires_at
    
    // Extend subscription by days
    if (extend_days && extend_days > 0) {
      const currentExpiry = currentSub.expires_at ? new Date(currentSub.expires_at) : new Date()
      const newExpiry = new Date(currentExpiry)
      newExpiry.setDate(newExpiry.getDate() + extend_days)
      updates.expires_at = newExpiry.toISOString()
    }

    const { data, error } = await serviceClient
      .from('user_subscription')
      .update(updates)
      .eq('id', id)
      .select()
      .single()

    if (error) throw error

    return NextResponse.json({ success: true, data })
  } catch (error) {
    console.error('Error updating subscription:', error)
    return NextResponse.json({ success: false, error: 'Failed to update subscription' }, { status: 500 })
  }
}
