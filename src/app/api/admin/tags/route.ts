/**
 * Admin Custom Tags API
 * GET /api/admin/tags - Get all custom tags
 * POST /api/admin/tags - Create new tag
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

const createTagSchema = z.object({
  name: z.string().min(2).max(50),
  description: z.string().optional(),
  icon: z.string().default('star'),
  color: z.string().regex(/^#[0-9A-Fa-f]{6}$/).default('#6366f1'),
  bg_color: z.string().regex(/^#[0-9A-Fa-f]{6}$/).default('#6366f1'),
  sort_order: z.number().int().default(0),
})

export async function GET(request: NextRequest) {
  const authResult = await validateAdminAuth(request)
  if (!authResult.success) {
    return NextResponse.json({ success: false, error: authResult.error }, { status: authResult.status || 401 })
  }

  try {
    const supabase = getServiceClient()
    const { data, error } = await supabase
      .from('custom_tag')
      .select('*')
      .order('sort_order', { ascending: true })

    if (error) throw error

    return NextResponse.json({ success: true, data })
  } catch (error) {
    console.error('Failed to fetch tags:', error)
    return NextResponse.json({ success: false, error: 'Failed to fetch tags' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  const authResult = await validateAdminAuth(request)
  if (!authResult.success) {
    return NextResponse.json({ success: false, error: authResult.error }, { status: authResult.status || 401 })
  }

  try {
    const body = await request.json()
    const validation = createTagSchema.safeParse(body)

    if (!validation.success) {
      return NextResponse.json({ success: false, error: validation.error.errors[0].message }, { status: 400 })
    }

    const supabase = getServiceClient()
    const { data, error } = await supabase
      .from('custom_tag')
      .insert(validation.data)
      .select()
      .single()

    if (error) throw error

    return NextResponse.json({ success: true, data }, { status: 201 })
  } catch (error: any) {
    console.error('Failed to create tag:', error)
    if (error?.code === '23505') {
      return NextResponse.json({ success: false, error: 'Tag name already exists' }, { status: 400 })
    }
    return NextResponse.json({ success: false, error: 'Failed to create tag' }, { status: 500 })
  }
}
