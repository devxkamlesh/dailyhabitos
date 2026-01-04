/**
 * Admin Tracking Codes API
 * GET /api/admin/tracking-codes - Get all tracking codes
 * POST /api/admin/tracking-codes - Create new tracking code
 */

import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { createClient as createServerClient } from '@/lib/supabase/server'

export const dynamic = 'force-dynamic'

function getServiceClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } }
  )
}

async function isAdmin(): Promise<boolean> {
  try {
    const authClient = await createServerClient()
    const { data: { user } } = await authClient.auth.getUser()
    if (!user) return false

    const supabase = getServiceClient()
    const { data: role } = await supabase
      .from('user_admin_role')
      .select('role_key')
      .eq('user_id', user.id)
      .or('expires_at.is.null,expires_at.gt.now()')
      .single()

    return !!role && ['super_admin', 'admin'].includes(role.role_key)
  } catch {
    return false
  }
}

export async function GET() {
  if (!await isAdmin()) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 403 })
  }

  try {
    const supabase = getServiceClient()
    const { data, error } = await supabase
      .from('tracking_code')
      .select('*')
      .order('created_at', { ascending: false })

    if (error) throw error

    return NextResponse.json({ success: true, data })
  } catch (error) {
    console.error('Failed to fetch tracking codes:', error)
    return NextResponse.json({ error: 'Failed to fetch tracking codes' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  if (!await isAdmin()) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 403 })
  }

  try {
    const body = await request.json()
    const { name, code_type, tracking_id, script_code, placement, is_active } = body

    if (!name || !code_type) {
      return NextResponse.json({ error: 'Name and code_type are required' }, { status: 400 })
    }

    const supabase = getServiceClient()
    const { data, error } = await supabase
      .from('tracking_code')
      .insert({
        name,
        code_type,
        tracking_id: tracking_id || null,
        script_code: script_code || null,
        placement: placement || 'head',
        is_active: is_active ?? true,
      })
      .select()
      .single()

    if (error) throw error

    return NextResponse.json({ success: true, data })
  } catch (error) {
    console.error('Failed to create tracking code:', error)
    return NextResponse.json({ error: 'Failed to create tracking code' }, { status: 500 })
  }
}
