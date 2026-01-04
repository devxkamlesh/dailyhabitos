import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createClient as createSupabaseClient } from '@supabase/supabase-js'
import { env } from '@/lib/config/env'

function getServiceClient() {
  return createSupabaseClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_KEY || env.SUPABASE_ANON_KEY, {
    auth: { autoRefreshToken: false, persistSession: false },
  })
}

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
    
    // Check if requester is super_admin or admin
    const { data: requesterRole } = await serviceClient
      .from('user_admin_role')
      .select('role_key')
      .eq('user_id', user.id)
      .single()
    
    if (!requesterRole || !['super_admin', 'admin'].includes(requesterRole.role_key)) {
      return NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 })
    }

    // Get target admin role
    const { data: targetRole } = await serviceClient
      .from('user_admin_role')
      .select('role_key, user_id')
      .eq('id', id)
      .single()

    if (!targetRole) {
      return NextResponse.json({ success: false, error: 'Admin role not found' }, { status: 404 })
    }

    // Cannot edit super_admin unless you are super_admin
    if (targetRole.role_key === 'super_admin' && requesterRole.role_key !== 'super_admin') {
      return NextResponse.json({ success: false, error: 'Cannot modify super admin' }, { status: 403 })
    }

    const body = await request.json()
    const { role_key, expires_at } = body

    // Only super_admin can promote to super_admin
    if (role_key === 'super_admin' && requesterRole.role_key !== 'super_admin') {
      return NextResponse.json({ success: false, error: 'Only super admins can create super admins' }, { status: 403 })
    }

    const { data: updated, error } = await serviceClient
      .from('user_admin_role')
      .update({
        role_key: role_key || targetRole.role_key,
        expires_at: expires_at,
      })
      .eq('id', id)
      .select()
      .single()

    if (error) throw error

    return NextResponse.json({ success: true, data: updated })
  } catch (error) {
    console.error('Error updating admin:', error)
    return NextResponse.json({ success: false, error: 'Failed to update admin' }, { status: 500 })
  }
}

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
    
    // Check if requester is super_admin or admin
    const { data: requesterRole } = await serviceClient
      .from('user_admin_role')
      .select('role_key')
      .eq('user_id', user.id)
      .single()
    
    if (!requesterRole || !['super_admin', 'admin'].includes(requesterRole.role_key)) {
      return NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 })
    }

    // Get target admin role
    const { data: targetRole } = await serviceClient
      .from('user_admin_role')
      .select('role_key, user_id')
      .eq('id', id)
      .single()

    if (!targetRole) {
      return NextResponse.json({ success: false, error: 'Admin role not found' }, { status: 404 })
    }

    // Cannot delete super_admin
    if (targetRole.role_key === 'super_admin') {
      return NextResponse.json({ success: false, error: 'Cannot remove super admin' }, { status: 403 })
    }

    // Cannot delete yourself
    if (targetRole.user_id === user.id) {
      return NextResponse.json({ success: false, error: 'Cannot remove yourself' }, { status: 400 })
    }

    const { error } = await serviceClient
      .from('user_admin_role')
      .delete()
      .eq('id', id)

    if (error) throw error

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Error removing admin:', error)
    return NextResponse.json({ success: false, error: 'Failed to remove admin' }, { status: 500 })
  }
}
