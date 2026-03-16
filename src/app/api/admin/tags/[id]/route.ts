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

    // Get assignments with user details
    const { data: assignments, error: assignError } = await supabase
      .from('user_custom_tag')
      .select(`
        id,
        assigned_at,
        expires_at,
        note,
        user_id,
        assigned_by
      `)
      .eq('tag_id', id)
      .order('assigned_at', { ascending: false })

    if (assignError) throw assignError

    // Get user details separately
    if (assignments && assignments.length > 0) {
      const userIds = assignments.map(a => a.user_id)
      const assignedByIds = assignments.map(a => a.assigned_by).filter(Boolean)
      
      // Get user emails
      const { data: users } = await supabase
        .from('user')
        .select('id, email')
        .in('id', [...userIds, ...assignedByIds])
      
      // Get user profiles
      const { data: profiles } = await supabase
        .from('user_profile')
        .select('user_id, display_name, avatar_url')
        .in('user_id', [...userIds, ...assignedByIds])
      
      // Create lookup maps
      const userMap = (users || []).reduce((acc, u) => {
        acc[u.id] = u
        return acc
      }, {} as Record<string, any>)
      
      const profileMap = (profiles || []).reduce((acc, p) => {
        acc[p.user_id] = p
        return acc
      }, {} as Record<string, any>)
      
      // Combine data
      const enrichedAssignments = assignments.map(a => ({
        ...a,
        user: {
          id: a.user_id,
          email: userMap[a.user_id]?.email,
          display_name: profileMap[a.user_id]?.display_name,
          avatar_url: profileMap[a.user_id]?.avatar_url,
        },
        assigned_by_user: a.assigned_by ? {
          id: a.assigned_by,
          email: userMap[a.assigned_by]?.email,
          display_name: profileMap[a.assigned_by]?.display_name,
        } : null,
      }))
      
      return NextResponse.json({ success: true, data: { ...tag, assignments: enrichedAssignments } })
    }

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
