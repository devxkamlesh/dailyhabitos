import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createServiceClient } from '@/lib/supabase/server'

export const dynamic = 'force-dynamic'

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })

    const serviceClient = createServiceClient()
    
    // Check admin role
    const { data: role } = await serviceClient
      .from('user_admin_role')
      .select('role_key')
      .eq('user_id', user.id)
      .single()
    
    if (!role || !['super_admin', 'admin'].includes(role.role_key)) {
      return NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 })
    }

    const { data: announcement, error } = await serviceClient
      .from('announcement')
      .select('*')
      .eq('id', id)
      .single()

    if (error) {
      return NextResponse.json({ success: false, error: 'Announcement not found' }, { status: 404 })
    }

    return NextResponse.json({ success: true, data: announcement })
  } catch (error) {
    console.error('Announcement GET error:', error)
    return NextResponse.json({ success: false, error: 'Failed to fetch announcement' }, { status: 500 })
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })

    const serviceClient = createServiceClient()
    
    // Check admin role
    const { data: role } = await serviceClient
      .from('user_admin_role')
      .select('role_key')
      .eq('user_id', user.id)
      .single()
    
    if (!role || !['super_admin', 'admin'].includes(role.role_key)) {
      return NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 })
    }

    const body = await request.json()
    const updates: Record<string, unknown> = { updated_at: new Date().toISOString() }

    // Only include fields that are provided
    if (body.title !== undefined) updates.title = body.title
    if (body.content !== undefined) updates.content = body.content
    if (body.type !== undefined) updates.type = body.type
    if (body.target_audience !== undefined) updates.target_audience = body.target_audience
    if (body.is_active !== undefined) updates.is_active = body.is_active
    if (body.starts_at !== undefined) updates.starts_at = body.starts_at || null
    if (body.ends_at !== undefined) updates.ends_at = body.ends_at || null
    if (body.priority !== undefined) updates.priority = body.priority

    const { data: announcement, error } = await serviceClient
      .from('announcement')
      .update(updates)
      .eq('id', id)
      .select()
      .single()

    if (error) {
      console.error('Error updating announcement:', error)
      return NextResponse.json({ success: false, error: error.message }, { status: 500 })
    }

    return NextResponse.json({ success: true, data: announcement })
  } catch (error) {
    console.error('Announcement PATCH error:', error)
    return NextResponse.json({ success: false, error: 'Failed to update announcement' }, { status: 500 })
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })

    const serviceClient = createServiceClient()
    
    // Check admin role
    const { data: role } = await serviceClient
      .from('user_admin_role')
      .select('role_key')
      .eq('user_id', user.id)
      .single()
    
    if (!role || !['super_admin', 'admin'].includes(role.role_key)) {
      return NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 })
    }

    // Delete dismissals first
    await serviceClient
      .from('announcement_dismissal')
      .delete()
      .eq('announcement_id', id)

    // Delete announcement
    const { error } = await serviceClient
      .from('announcement')
      .delete()
      .eq('id', id)

    if (error) {
      console.error('Error deleting announcement:', error)
      return NextResponse.json({ success: false, error: error.message }, { status: 500 })
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Announcement DELETE error:', error)
    return NextResponse.json({ success: false, error: 'Failed to delete announcement' }, { status: 500 })
  }
}
