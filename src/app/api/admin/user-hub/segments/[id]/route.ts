/**
 * Single Segment API
 * DELETE /api/admin/user-hub/segments/[id] - Delete segment
 */

import { NextRequest, NextResponse } from 'next/server'
import { validateAdminAuth } from '@/lib/middleware/admin-auth'
import { createClient } from '@supabase/supabase-js'

export const dynamic = 'force-dynamic'

function getServiceClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } }
  )
}

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const authResult = await validateAdminAuth(request)
  if (!authResult.success || !authResult.context) {
    return NextResponse.json({ success: false, error: authResult.error }, { status: authResult.status || 401 })
  }

  const { id } = await params

  try {
    const supabase = getServiceClient()
    
    // Only allow deleting own segments
    const { error } = await supabase
      .from('admin_saved_segment')
      .delete()
      .eq('id', id)
      .eq('created_by', authResult.context.userId)

    if (error) throw error

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Failed to delete segment:', error)
    return NextResponse.json({ success: false, error: 'Failed to delete segment' }, { status: 500 })
  }
}
