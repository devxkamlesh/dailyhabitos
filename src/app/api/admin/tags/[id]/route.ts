/**
 * Admin Custom Tags API - Single Tag Operations
 * GET /api/admin/tags/[id] - Get single tag with assigned users
 * PATCH /api/admin/tags/[id] - Update tag
 * DELETE /api/admin/tags/[id] - Delete tag
 */

import { NextRequest, NextResponse } from 'next/server'
import { validateAdminAuth } from '@/lib/middleware/admin-auth'
import { createClient } from '@supabase/supabase-js'
import { z } from 'zod'

export const dynamic = 'force-dynamic'

function getServiceClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } }
  )
}

const updateTagSchema = z.object({
  name: z.string().min(2).max(50).optional(),
  description: z.string().optional(),
  icon: z.string().optional(),
  color: z.string().regex(/^#[0-9A-Fa-f]{6}$/).optional(),
  bg_color: z.string().regex(/^#[0-9A-Fa-f]{6}$/).optional(),
  sort_order: z.number().int().optional(),
  is_active: z.boolean().optional(),
})

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const authResult = await validateAdminAuth(request)
  if (!authResult.success) {
    return NextResponse.json({ success: false, error: authResult.error }, { status: authResult.status || 401 })
  }

  const { id } = await params

  try {
    const supabase = getServiceClient()
    
    // Get tag with assigned users
    const { data: tag, error: tagError } = await supabase
      .from('custom_tag')
      .select('*')
      .eq('id', id)
      .single()

    if (tagError) throw tagError

    const { data: assignments, error: assignError } = await supabase
      .from('user_custom_tag')
      .select(`
        id,
        assigned_at,
        expires_at,
        note,
        user:user_id (id, email, display_name, avatar_url),
        assigned_by_user:assigned_by (id, email, display_name)
      `)
      .eq('tag_id', id)
      .order('assigned_at', { ascending: false })

    if (assignError) throw assignError

    return NextResponse.json({ success: true, data: { ...tag, assignments } })
  } catch (error) {
    console.error('Failed to fetch tag:', error)
    return NextResponse.json({ success: false, error: 'Failed to fetch tag' }, { status: 500 })
  }
}

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const authResult = await validateAdminAuth(request)
  if (!authResult.success) {
    return NextResponse.json({ success: false, error: authResult.error }, { status: authResult.status || 401 })
  }

  const { id } = await params

  try {
    const body = await request.json()
    const validation = updateTagSchema.safeParse(body)

    if (!validation.success) {
      return NextResponse.json({ success: false, error: validation.error.errors[0].message }, { status: 400 })
    }

    const supabase = getServiceClient()
    const { data, error } = await supabase
      .from('custom_tag')
      .update({ ...validation.data, updated_at: new Date().toISOString() })
      .eq('id', id)
      .select()
      .single()

    if (error) throw error

    return NextResponse.json({ success: true, data })
  } catch (error) {
    console.error('Failed to update tag:', error)
    return NextResponse.json({ success: false, error: 'Failed to update tag' }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const authResult = await validateAdminAuth(request)
  if (!authResult.success) {
    return NextResponse.json({ success: false, error: authResult.error }, { status: authResult.status || 401 })
  }

  const { id } = await params

  try {
    const supabase = getServiceClient()
    const { error } = await supabase
      .from('custom_tag')
      .delete()
      .eq('id', id)

    if (error) throw error

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Failed to delete tag:', error)
    return NextResponse.json({ success: false, error: 'Failed to delete tag' }, { status: 500 })
  }
}
