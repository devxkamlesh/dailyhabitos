/**
 * Public Tracking Codes API
 * GET /api/tracking-codes - Get active tracking codes for injection
 */

import { NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

export const dynamic = 'force-dynamic'

function getServiceClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } }
  )
}

export async function GET() {
  try {
    const supabase = getServiceClient()
    const { data, error } = await supabase
      .from('tracking_code')
      .select('code_type, tracking_id, script_code, placement')
      .eq('is_active', true)
      .order('placement')

    if (error) throw error

    return NextResponse.json({ 
      success: true, 
      data: data || [],
    }, {
      headers: {
        'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=300'
      }
    })
  } catch (error) {
    console.error('Failed to fetch tracking codes:', error)
    return NextResponse.json({ success: true, data: [] })
  }
}
