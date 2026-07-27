/**
 * Admin Notification Templates API
 * GET /api/admin/notifications/templates - Get all templates
 * POST /api/admin/notifications/templates - Create template
 */

export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { createServiceClient } from '@/lib/db/server'
import { validateAdminAuth, adminAuthError } from '@/lib/middleware/admin-auth'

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
    const authResult = await validateAdminAuth(req)
    if (!authResult.success || !authResult.context) {
      return adminAuthError(authResult)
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
    const authResult = await validateAdminAuth(req)
    if (!authResult.success || !authResult.context) {
      return adminAuthError(authResult)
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
