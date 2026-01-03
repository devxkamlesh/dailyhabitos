import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { validateAdminAuth, adminAuthError } from '@/lib/middleware/admin-auth'

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
)

// PATCH - Update feature request
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const authResult = await validateAdminAuth(request)
  if (!authResult.success) {
    return adminAuthError(authResult)
  }

  try {
    const { id } = await params
    const body = await request.json()
    const { status, quarter, is_public } = body

    const updateData: Record<string, unknown> = { updated_at: new Date().toISOString() }
    if (status !== undefined) updateData.status = status
    if (quarter !== undefined) updateData.quarter = quarter || null
    if (is_public !== undefined) updateData.is_public = is_public

    const { data, error } = await supabase
      .from('feature_request')
      .update(updateData)
      .eq('id', id)
      .select()
      .single()

    if (error) throw error

    return NextResponse.json({ success: true, feature: data })
  } catch (error) {
    console.error('Error updating feature:', error)
    return NextResponse.json({ error: 'Failed to update feature' }, { status: 500 })
  }
}

// DELETE - Delete feature request
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const authResult = await validateAdminAuth(request)
  if (!authResult.success) {
    return adminAuthError(authResult)
  }

  try {
    const { id } = await params

    // First delete all votes for this feature
    await supabase
      .from('feature_vote')
      .delete()
      .eq('feature_id', id)

    // Then delete the feature
    const { error } = await supabase
      .from('feature_request')
      .delete()
      .eq('id', id)

    if (error) throw error

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Error deleting feature:', error)
    return NextResponse.json({ error: 'Failed to delete feature' }, { status: 500 })
  }
}
