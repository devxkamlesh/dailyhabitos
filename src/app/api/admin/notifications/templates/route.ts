/**
 * Admin Notification Templates API
 * GET /api/admin/notifications/templates - Get all templates
 * POST /api/admin/notifications/templates - Create template
 */

export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { createServiceClient } from '@/lib/supabase/server'
import { validateAuth } from '@/lib/middleware/auth'

async function isAdmin(userId: string): Promise<boolean> {
  const supabase = createServiceClient()
  const { data } = await supabase
    .from('user_admin_role')
    .select('role_key')
    .eq('user_id', userId)
    .single()
  return data?.role_key === 'super_admin' || data?.role_key === 'admin'
}

const templateSchema = z.object({
  key: z.string().min(1).max(50).regex(/^[a-z_]+$/),
  name: z.string().min(1).max(100),
  title: z.string().min(1).max(100),
  body: z.string().min(1).max(500),
  icon: z.string().optional(),
  action_url: z.string().optional(),
  channel: z.enum(['push', 'email', 'both']).default('push'),
  variables: z.array(z.string()).optional(),
})

export async function GET(req: NextRequest) {
  try {
    const authResult = await validateAuth(req)
    if (!authResult.success || !authResult.context) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    if (!(await isAdmin(authResult.context.userId))) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const supabase = createServiceClient()
    const { data: templates, error } = await supabase
      .from('notification_template')
      .select('*')
      .order('created_at', { ascending: false })

    if (error) {
      return NextResponse.json({ error: 'Database error' }, { status: 500 })
    }

    return NextResponse.json({ templates })
  } catch (error) {
    console.error('Admin templates GET error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function POST(req: NextRequest) {
  try {
    const authResult = await validateAuth(req)
    if (!authResult.success || !authResult.context) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    if (!(await isAdmin(authResult.context.userId))) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const body = await req.json()
    const validation = templateSchema.safeParse(body)
    if (!validation.success) {
      return NextResponse.json({ error: 'Invalid request', details: validation.error.errors }, { status: 400 })
    }

    const supabase = createServiceClient()
    const { data, error } = await supabase
      .from('notification_template')
      .insert(validation.data)
      .select()
      .single()

    if (error) {
      if (error.code === '23505') {
        return NextResponse.json({ error: 'Template key already exists' }, { status: 400 })
      }
      return NextResponse.json({ error: 'Database error' }, { status: 500 })
    }

    return NextResponse.json({ template: data })
  } catch (error) {
    console.error('Admin templates POST error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
