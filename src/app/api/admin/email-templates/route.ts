/**
 * Admin Email Templates API
 * GET /api/admin/email-templates - Get all email templates
 * POST /api/admin/email-templates - Create email template
 */

export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { createServiceClient } from '@/lib/db/server'
import { validateAdminAuth, adminAuthError } from '@/lib/middleware/admin-auth'

const templateSchema = z.object({
  key: z.string().min(1).max(50).regex(/^[a-z_]+$/),
  name: z.string().min(1).max(100),
  subject: z.string().min(1).max(200),
  body_html: z.string().min(1),
  body_text: z.string().optional().default(''),
  variables: z.array(z.string()).optional().default([]),
  is_active: z.boolean().optional().default(true),
})

export async function GET(req: NextRequest) {
  try {
    const authResult = await validateAdminAuth(req)
    if (!authResult.success || !authResult.context) {
      return adminAuthError(authResult)
    }

    const supabase = createServiceClient()
    const { data: templates, error } = await supabase
      .from('email_template')
      .select('*')
      .order('created_at', { ascending: false })

    if (error) {
      // Table might not exist yet
      if (error.code === '42P01') {
        return NextResponse.json({ success: true, data: [] })
      }
      return NextResponse.json({ error: 'Database error' }, { status: 500 })
    }

    return NextResponse.json({ success: true, data: templates })
  } catch (error) {
    console.error('Admin email templates GET error:', error)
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
      .from('email_template')
      .insert(validation.data)
      .select()
      .single()

    if (error) {
      if (error.code === '23505') {
        return NextResponse.json({ error: 'Template key already exists' }, { status: 400 })
      }
      return NextResponse.json({ error: 'Database error' }, { status: 500 })
    }

    return NextResponse.json({ success: true, data })
  } catch (error) {
    console.error('Admin email templates POST error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
