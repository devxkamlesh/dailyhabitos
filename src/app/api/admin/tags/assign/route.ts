/**
 * Admin Tag Assignment API
 * POST /api/admin/tags/assign - Assign tag to user
 * DELETE /api/admin/tags/assign - Remove tag from user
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

const assignTagSchema = z.object({
  user_id: z.string().uuid(),
  tag_id: z.string().uuid(),
  expires_at: z.string().datetime().optional(),
  note: z.string().max(500).optional(),
})

const removeTagSchema = z.object({
  user_id: z.string().uuid(),
  tag_id: z.string().uuid(),
})

export async function POST(request: NextRequest) {
  const authResult = await validateAdminAuth(request)
  if (!authResult.success || !authResult.context) {
    return NextResponse.json({ success: false, error: authResult.error }, { status: authResult.status || 401 })
  }

  try {
    const body = await request.json()
    const validation = assignTagSchema.safeParse(body)

    if (!validation.success) {
      return NextResponse.json({ success: false, error: validation.error.errors[0].message }, { status: 400 })
    }

    const { user_id, tag_id, expires_at, note } = validation.data
    const adminId = authResult.context.userId

    const supabase = getServiceClient()
    
    // Check if tag exists and is active
    const { data: tag, error: tagError } = await supabase
      .from('custom_tag')
      .select('id, name')
      .eq('id', tag_id)
      .eq('is_active', true)
      .single()

    if (tagError || !tag) {
      return NextResponse.json({ success: false, error: 'Tag not found or inactive' }, { status: 404 })
    }

    // Assign tag
    const { data, error } = await supabase
      .from('user_custom_tag')
      .upsert({
        user_id,
        tag_id,
        assigned_by: adminId,
        assigned_at: new Date().toISOString(),
        expires_at: expires_at || null,
        note: note || null,
      }, { onConflict: 'user_id,tag_id' })
      .select()
      .single()

    if (error) throw error

    return NextResponse.json({ success: true, data, message: `Tag "${tag.name}" assigned successfully` }, { status: 201 })
  } catch (error) {
    console.error('Failed to assign tag:', error)
    return NextResponse.json({ success: false, error: 'Failed to assign tag' }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest) {
  const authResult = await validateAdminAuth(request)
  if (!authResult.success) {
    return NextResponse.json({ success: false, error: authResult.error }, { status: authResult.status || 401 })
  }

  try {
    const body = await request.json()
    const validation = removeTagSchema.safeParse(body)

    if (!validation.success) {
      return NextResponse.json({ success: false, error: validation.error.errors[0].message }, { status: 400 })
    }

    const { user_id, tag_id } = validation.data

    const supabase = getServiceClient()
    const { error } = await supabase
      .from('user_custom_tag')
      .delete()
      .eq('user_id', user_id)
      .eq('tag_id', tag_id)

    if (error) throw error

    return NextResponse.json({ success: true, message: 'Tag removed successfully' })
  } catch (error) {
    console.error('Failed to remove tag:', error)
    return NextResponse.json({ success: false, error: 'Failed to remove tag' }, { status: 500 })
  }
}
