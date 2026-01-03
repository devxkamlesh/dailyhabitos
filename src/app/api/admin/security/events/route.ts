/**
 * Admin Security Events API
 * GET /api/admin/security/events - Get security events
 */

export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { validateAdminAuth } from '@/lib/middleware/admin-auth'

function getServiceClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } }
  )
}

export async function GET(request: NextRequest) {
  try {
    const authResult = await validateAdminAuth(request)
    if (!authResult.success) {
      return NextResponse.json({ success: false, error: authResult.error }, { status: authResult.status || 401 })
    }

    const { searchParams } = new URL(request.url)
    const limit = Math.min(parseInt(searchParams.get('limit') || '50'), 200)
    const offset = parseInt(searchParams.get('offset') || '0')
    const eventType = searchParams.get('type')

    const supabase = getServiceClient()

    // Try to get events from security_audit_log first, fallback to audit_log
    let events: Array<{
      id: string
      type: string
      user_id: string | null
      user_email: string | null
      ip_address: string
      description: string
      created_at: string
    }> = []

    // Try security_audit_log table
    const { data: securityEvents, error: securityError } = await supabase
      .from('security_audit_log')
      .select('*')
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1)

    if (!securityError && securityEvents && securityEvents.length > 0) {
      // Get user emails for the events
      const userIds = [...new Set(securityEvents.filter(e => e.user_id).map(e => e.user_id))]
      const { data: users } = userIds.length > 0 
        ? await supabase.from('user').select('id, email').in('id', userIds)
        : { data: [] }
      
      const userMap = new Map(users?.map(u => [u.id, u.email]) || [])

      events = securityEvents.map(event => ({
        id: event.id,
        type: mapEventType(event.event_type, event.action),
        user_id: event.user_id,
        user_email: event.user_id ? userMap.get(event.user_id) || null : null,
        ip_address: event.ip_address || 'unknown',
        description: buildDescription(event),
        created_at: event.created_at,
      }))
    } else {
      // Fallback to audit_log for security-related events
      let query = supabase
        .from('audit_log')
        .select('*')
        .in('action', [
          'admin_auth_attempt',
          'login_failed',
          'password_changed',
          'account_locked',
          'suspicious_activity',
          'rate_limit_exceeded',
          'permission_denied',
        ])
        .order('created_at', { ascending: false })
        .range(offset, offset + limit - 1)

      if (eventType) {
        query = query.eq('action', eventType)
      }

      const { data: auditEvents } = await query

      if (auditEvents) {
        const userIds = [...new Set(auditEvents.filter(e => e.actor_id).map(e => e.actor_id))]
        const { data: users } = userIds.length > 0
          ? await supabase.from('user').select('id, email').in('id', userIds)
          : { data: [] }
        
        const userMap = new Map(users?.map(u => [u.id, u.email]) || [])

        events = auditEvents.map(event => ({
          id: event.id,
          type: mapAuditAction(event.action),
          user_id: event.actor_id,
          user_email: event.actor_id ? userMap.get(event.actor_id) || null : null,
          ip_address: event.ip_address?.toString() || (event.metadata as Record<string, unknown>)?.ip as string || 'unknown',
          description: buildAuditDescription(event),
          created_at: event.created_at,
        }))
      }
    }

    // Filter by type if specified
    if (eventType) {
      events = events.filter(e => e.type === eventType)
    }

    return NextResponse.json({ success: true, data: events })
  } catch (error) {
    console.error('Security events GET error:', error)
    return NextResponse.json({ success: false, error: 'Failed to fetch security events' }, { status: 500 })
  }
}

function mapEventType(eventType: string, action: string): string {
  if (action.includes('login') || action.includes('auth')) {
    if (action.includes('fail') || action.includes('denied')) return 'login_failed'
    return 'login_success'
  }
  if (action.includes('password')) return 'password_changed'
  if (action.includes('lock') || action.includes('ban')) return 'account_locked'
  if (action.includes('rate_limit')) return 'rate_limited'
  return 'suspicious_activity'
}

function mapAuditAction(action: string): string {
  switch (action) {
    case 'admin_auth_attempt': return 'login_failed'
    case 'login_failed': return 'login_failed'
    case 'password_changed': return 'password_changed'
    case 'account_locked': return 'account_locked'
    case 'rate_limit_exceeded': return 'rate_limited'
    default: return 'suspicious_activity'
  }
}

function buildDescription(event: Record<string, unknown>): string {
  const metadata = event.metadata as Record<string, unknown> || {}
  const action = event.action as string || ''
  
  if (metadata.reason) return String(metadata.reason)
  if (metadata.message) return String(metadata.message)
  
  return `Security event: ${action}`
}

function buildAuditDescription(event: Record<string, unknown>): string {
  const metadata = event.metadata as Record<string, unknown> || {}
  const action = event.action as string || ''
  
  if (metadata.reason) return String(metadata.reason)
  if (metadata.success === false) return `Failed: ${metadata.reason || action}`
  if (metadata.path) return `${action} on ${metadata.path}`
  
  return action.replace(/_/g, ' ')
}
