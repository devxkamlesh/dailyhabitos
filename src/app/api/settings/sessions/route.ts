/**
 * GET /api/settings/sessions - Get user's active sessions
 */

export const dynamic = 'force-dynamic'

import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createClient as createAdminClient } from '@supabase/supabase-js'

export async function GET() {
  try {
    const supabase = await createClient()
    
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    if (authError || !user) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: 401 }
      )
    }

    // Get current session
    const { data: { session: currentSession } } = await supabase.auth.getSession()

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

    // Use Admin API to list sessions
    const { data, error } = await adminClient.auth.admin.listUserSessions(user.id)

    if (error) {
      console.error('Error fetching sessions:', error)
      return NextResponse.json(
        { success: false, error: 'Failed to fetch sessions' },
        { status: 500 }
      )
    }

    // Format sessions
    const sessions = (data || []).map(session => ({
      id: session.id,
      user_id: user.id,
      created_at: session.created_at,
      updated_at: session.refreshed_at || session.created_at,
      ip_address: session.ip,
      user_agent: session.user_agent,
      is_current: currentSession && session.id === currentSession.access_token
    }))

    return NextResponse.json({
      success: true,
      data: { sessions }
    })
  } catch (error) {
    console.error('Session fetch error:', error)
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    )
  }
}
