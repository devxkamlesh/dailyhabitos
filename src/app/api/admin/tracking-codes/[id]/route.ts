/**
 * Admin Tracking Codes API - Single Code Operations
 * GET /api/admin/tracking-codes/[id] - Get single tracking code
 * PATCH /api/admin/tracking-codes/[id] - Update tracking code
 * DELETE /api/admin/tracking-codes/[id] - Delete tracking code
 */

import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { createClient as createServerClient } from '@/lib/supabase/server'

export const dynamic = 'force-dynamic'

function getServiceClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } }
  )
}

async function isAdmin(): Promise<boolean> {
  try {
    const authClient = await createServerClient()
    const { data: { user } } = await authClient.auth.getUser()
    if (!user) return false

    const supabase = getServiceClient()
    const { data: role } = await supabase
      .from('user_admin_role')
      .select('role_key')
      .eq('user_id', user.id)
      .or('expires_at.is.null,expires_at.gt.now()')
      .single()

    return !!role && ['super_admin', 'admin'].includes(role.role_key)
  } catch {
    return false
  }
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  if (!await isAdmin()) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 403 })
  }

  try {
    const { id } = await params
    const supabase = getServiceClient()
    const { data, error } = await supabase
      .from('tracking_code')
      .select('*')
      .eq('id', id)
      .single()

    if (error) throw error

    return NextResponse.json({ success: true, data })
  } catch (error) {
    console.error('Failed to fetch tracking code:', error)
    return NextResponse.json({ error: 'Failed to fetch tracking code' }, { status: 500 })
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  if (!await isAdmin()) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 403 })
  }

  try {
    const { id } = await params
    const body = await request.json()
    
    const updateData: Record<string, any> = { updated_at: new Date().toISOString() }
    
    if (body.name !== undefined) updateData.name = body.name
    if (body.code_type !== undefined) updateData.code_type = body.code_type
    if (body.tracking_id !== undefined) updateData.tracking_id = body.tracking_id || null
    if (body.script_code !== undefined) updateData.script_code = body.script_code || null
    if (body.placement !== undefined) updateData.placement = body.placement
    if (body.is_active !== undefined) updateData.is_active = body.is_active

    const supabase = getServiceClient()
    const { data, error } = await supabase
      .from('tracking_code')
      .update(updateData)
      .eq('id', id)
      .select()
      .single()

    if (error) throw error

    return NextResponse.json({ success: true, data })
  } catch (error) {
    console.error('Failed to update tracking code:', error)
    return NextResponse.json({ error: 'Failed to update tracking code' }, { status: 500 })
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  if (!await isAdmin()) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 403 })
  }

  try {
    const { id } = await params
    const supabase = getServiceClient()
    const { error } = await supabase
      .from('tracking_code')
      .delete()
      .eq('id', id)

    if (error) throw error

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Failed to delete tracking code:', error)
    return NextResponse.json({ error: 'Failed to delete tracking code' }, { status: 500 })
  }
}
