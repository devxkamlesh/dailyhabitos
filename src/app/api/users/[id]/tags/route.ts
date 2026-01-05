/**
 * User Tags API
 * GET /api/users/[id]/tags - Get user's custom tags
 */

import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

export const dynamic = 'force-dynamic'

function getServiceClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } }
  )
}

export async function GET(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params

  try {
    const supabase = getServiceClient()
    
    const { data, error } = await supabase
      .from('user_custom_tag')
      .select(`
        id,
        assigned_at,
        expires_at,
        tag:tag_id (
          id,
          name,
          description,
          icon,
          color,
          bg_color
        )
      `)
      .eq('user_id', id)
      .or('expires_at.is.null,expires_at.gt.now()')

    if (error) throw error

    // Filter out expired tags and format response
    const tags = (data || [])
      .filter(item => item.tag)
      .map(item => ({
        id: (item.tag as any).id,
        name: (item.tag as any).name,
        description: (item.tag as any).description,
        icon: (item.tag as any).icon,
        color: (item.tag as any).color,
        bg_color: (item.tag as any).bg_color,
        assigned_at: item.assigned_at,
      }))

    return NextResponse.json({ success: true, data: tags })
  } catch (error) {
    console.error('Failed to fetch user tags:', error)
    return NextResponse.json({ success: true, data: [] })
  }
}
