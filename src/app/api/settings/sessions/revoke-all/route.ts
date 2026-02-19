/**
 * POST /api/settings/sessions/revoke-all - Revoke all sessions except current
 */

export const dynamic = 'force-dynamic'

import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createClient as createAdminClient } from '@supabase/supabase-js'

export async function POST() {
  try {
    const supabase = await createClient()
    
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    if (authError || !user) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: 401 }
      )
    }

    // Get current session to preserve it
    const { data: { session: currentSession } } = await supabase.auth.getSession()

    if (!currentSession) {
      return NextResponse.json(
        { success: false, error: 'No active session' },
        { status: 400 }
      )
    }

    // Create admin client with service role key
    const adminClient = createAdminClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!,
      {
        auth: {
          autoRefreshToken: false,
          persistSession: false
        }
      }
    )

    // Get all user sessions
    const { data: sessions, error: listError } = await adminClient.auth.admin.listUserSessions(user.id)

    if (listError) {
      console.error('Error listing sessions:', listError)
      return NextResponse.json(
        { success: false, error: 'Failed to list sessions' },
        { status: 500 }
      )
    }

    // Revoke all sessions except current
    let revokedCount = 0
    for (const session of sessions || []) {
      if (session.id !== currentSession.access_token) {
        const { error } = await adminClient.auth.admin.deleteSession(session.id)
        if (!error) {
          revokedCount++
        }
      }
    }

    return NextResponse.json({
      success: true,
      message: `${revokedCount} session(s) revoked successfully`
    })
  } catch (error) {
    console.error('Session revoke-all error:', error)
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    )
  }
}
