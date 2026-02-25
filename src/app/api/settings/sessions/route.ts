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

    if (!currentSession) {
      return NextResponse.json({
        success: true,
        data: { sessions: [] }
      })
    }

    // Format current session
    // Note: Supabase doesn't provide a way to list all user sessions via API
    // We can only access the current session
    const sessions = [{
      id: currentSession.access_token.substring(0, 8), // Use first 8 chars as ID
      user_id: user.id,
      created_at: new Date(currentSession.user.created_at || Date.now()).toISOString(),
      updated_at: new Date().toISOString(),
      ip_address: 'Current session',
      user_agent: 'Current device',
      is_current: true
    }]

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
