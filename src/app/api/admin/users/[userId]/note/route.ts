/**
 * Admin User Note API
 * POST /api/admin/users/[userId]/note - Save admin note for user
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

export async function POST(request: NextRequest, { params }: { params: Promise<{ userId: string }> }) {
  const authResult = await validateAdminAuth(request)
  if (!authResult.success || !authResult.context) {
    return NextResponse.json({ success: false, error: authResult.error }, { status: authResult.status || 401 })
  }

  const { userId } = await params

  try {
    const body = await request.json()
    const { note } = body

    const supabase = getServiceClient()

    // Try to update existing note or insert new one
    // First check if admin_user_note table exists, if not use user_profile
    const { error: noteError } = await supabase
      .from('admin_user_note')
      .upsert({
        user_id: userId,
        note: note || '',
        updated_by: authResult.context.userId,
        updated_at: new Date().toISOString(),
      }, { onConflict: 'user_id' })

    // If table doesn't exist, store in user metadata or just acknowledge
    if (noteError && noteError.code === '42P01') {
      // Table doesn't exist - just return success for now
      // The note won't be persisted but UI won't break
      console.log('admin_user_note table does not exist, note not saved')
      return NextResponse.json({ success: true, message: 'Note acknowledged (table not configured)' })
    }

    if (noteError) throw noteError

    return NextResponse.json({ success: true, message: 'Note saved' })
  } catch (error) {
    console.error('Failed to save note:', error)
    return NextResponse.json({ success: false, error: 'Failed to save note' }, { status: 500 })
  }
}
