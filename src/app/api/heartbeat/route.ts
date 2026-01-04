import { NextRequest, NextResponse } from 'next/server'
import { createClient, createServiceClient } from '@/lib/supabase/server'

export const dynamic = 'force-dynamic'

/**
 * Heartbeat API - Called periodically from client to track user activity
 * This enables real-time session tracking in admin panel
 * 
 * Similar to Google Analytics beacon but simpler:
 * - Tracks page views
 * - Tracks user presence
 * - Stores in api_logs for analysis
 */
export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    
    if (!user) {
      return NextResponse.json({ success: false }, { status: 401 })
    }

    // Handle both JSON and text body (for sendBeacon)
    let body: { page?: string; reason?: string } = {}
    try {
      const text = await request.text()
      body = JSON.parse(text)
    } catch {
      body = {}
    }
    
    const currentPage = body.page || '/dashboard'
    const reason = body.reason || 'heartbeat'
    
    const serviceClient = createServiceClient()
    
    // Get client info
    const userAgent = request.headers.get('user-agent') || ''
    const forwardedFor = request.headers.get('x-forwarded-for')
    const realIp = request.headers.get('x-real-ip')
    const cfIp = request.headers.get('cf-connecting-ip')
    const ipAddress = forwardedFor?.split(',')[0].trim() || realIp || cfIp || '127.0.0.1'

    // Log heartbeat to api_logs for session tracking
    await serviceClient.from('api_logs').insert({
      method: 'HEARTBEAT',
      path: currentPage,
      status_code: 200,
      response_time: 0,
      user_id: user.id,
      ip_address: ipAddress,
      user_agent: userAgent,
      error_message: reason, // Store reason in error_message field for debugging
    })

    return NextResponse.json({ success: true, timestamp: new Date().toISOString() })
  } catch (error) {
    console.error('Heartbeat error:', error)
    return NextResponse.json({ success: false }, { status: 500 })
  }
}
