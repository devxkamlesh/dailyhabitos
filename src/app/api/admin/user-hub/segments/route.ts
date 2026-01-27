/**
 * Saved Segments API
 * GET /api/admin/user-hub/segments - Get all segments
 * POST /api/admin/user-hub/segments - Create new segment
 */

import { NextRequest, NextResponse } from 'next/server'
import { validateAdminAuth } from '@/lib/middleware/admin-auth'
import { createClient } from '@supabase/supabase-js'
import { z } from 'zod'

export const dynamic = 'force-dynamic'

function getServiceClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } }
  )
}

const createSegmentSchema = z.object({
  name: z.string().min(2).max(100),
  description: z.string().optional(),
  filters: z.record(z.any()),
  icon: z.string().default('users'),
  color: z.string().default('#6366f1'),
  is_shared: z.boolean().default(false),
})

export async function GET(request: NextRequest) {
  const authResult = await validateAdminAuth(request)
  if (!authResult.success || !authResult.context) {
    return NextResponse.json({ success: false, error: authResult.error }, { status: authResult.status || 401 })
  }

  try {
    const supabase = getServiceClient()
    const userId = authResult.context.userId

    // Get user's own segments and shared segments
    const { data, error } = await supabase
      .from('admin_saved_segment')
      .select('*')
      .or(`created_by.eq.${userId},is_shared.eq.true`)
      .order('sort_order', { ascending: true })

    if (error) {
      // Table might not exist yet
      if (error.code === '42P01') {
        return NextResponse.json({ success: true, data: getDefaultSegments() })
      }
      throw error
    }

    return NextResponse.json({ success: true, data: data || getDefaultSegments() })
  } catch (error) {
    console.error('Failed to fetch segments:', error)
    // Return default segments on error
    return NextResponse.json({ success: true, data: getDefaultSegments() })
  }
}

export async function POST(request: NextRequest) {
  const authResult = await validateAdminAuth(request)
  if (!authResult.success || !authResult.context) {
    return NextResponse.json({ success: false, error: authResult.error }, { status: authResult.status || 401 })
  }

  try {
    const body = await request.json()
    const validation = createSegmentSchema.safeParse(body)

    if (!validation.success) {
      return NextResponse.json({ success: false, error: validation.error.errors[0].message }, { status: 400 })
    }

    const supabase = getServiceClient()
    const { data, error } = await supabase
      .from('admin_saved_segment')
      .insert({
        ...validation.data,
        created_by: authResult.context.userId,
      })
      .select()
      .single()

    if (error) {
      if (error.code === '42P01') {
        return NextResponse.json({ success: false, error: 'Segments table not configured. Run migration first.' }, { status: 500 })
      }
      throw error
    }

    return NextResponse.json({ success: true, data }, { status: 201 })
  } catch (error) {
    console.error('Failed to create segment:', error)
    return NextResponse.json({ success: false, error: 'Failed to create segment' }, { status: 500 })
  }
}

// Default segments when table doesn't exist
function getDefaultSegments() {
  return [
    { id: 'default-1', name: 'Pro Users', filters: { plans: ['pro'] }, icon: 'crown', color: '#3B82F6', is_shared: true },
    { id: 'default-2', name: 'At Risk', filters: { activity: 'dormant' }, icon: 'alert-triangle', color: '#EAB308', is_shared: true },
    { id: 'default-3', name: 'Power Users', filters: { streakStatus: 'on_fire' }, icon: 'flame', color: '#F97316', is_shared: true },
    { id: 'default-4', name: 'Premium', filters: { plans: ['premium'] }, icon: 'crown', color: '#F59E0B', is_shared: true },
  ]
}
