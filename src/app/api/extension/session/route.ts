/**
 * Extension Session API
 * GET /api/extension/session - Get current session for extension
 */

import { NextRequest, NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { createServerClient } from '@supabase/ssr'

export async function GET(request: NextRequest) {
  try {
    const cookieStore = await cookies()
    
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          getAll() { return cookieStore.getAll() },
          setAll() {},
        },
      }
    )

    const { data: { session }, error } = await supabase.auth.getSession()
    
    if (error || !session) {
      return NextResponse.json({ session: null })
    }

    // Return minimal session data for extension
    return NextResponse.json({
      session: {
        access_token: session.access_token,
        expires_at: session.expires_at,
      }
    })
  } catch (error) {
    console.error('Extension session error:', error)
    return NextResponse.json({ session: null })
  }
}
